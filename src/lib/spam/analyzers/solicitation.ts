import { getEmailAddress } from "@/lib/email/address";
import type { ParsedEmail } from "@/lib/email/parse";
import { registrableDomain } from "../domain-utils";
import type { PreparedSpamContent, SpamSignal } from "../types";
import { SPAM_WEIGHTS } from "../weights";

/** Each entry is one kind of search-optimisation or traffic pitch; a message must match at least two kinds. */
const PITCH_PATTERNS: RegExp[] = [
	/\b(?:submit|list|add|register)\b[^\n]{0,70}\bto\b[^\n]{0,20}\bsearch engines?\b/i,
	/\b(?:rank(?:ing|ings)?|first page|page one|top (?:spot|position|results?))\b[^.\n]{0,40}\bgoogle\b/i,
	/\b(?:quality |cheap |high[- ]da |premium )?backlinks?\b/i,
	/\b(?:boost|increase|improve|grow|drive)\b[^.\n]{0,30}\b(?:traffic|rankings?|visibility|seo)\b/i,
	/\bseo (?:audit|services?|packages?|report|expert|specialist|campaign)\b/i,
	/\bguaranteed (?:rankings?|traffic|results|visitors)\b/i,
];

/** Consumer affiliate / promo spam phrases (matches subject + visible text). */
const CONSUMER_PROMO_PATTERNS: RegExp[] = [
	/\b(?:claim your|you(?:'ve| have) been selected|congratulations[!,.]|winner|unclaimed)\b/i,
	/\b(?:limited[- ]time offer|act now|expires tonight|last chance|order today)\b/i,
	/\b(?:risk[- ]free trial|free bottle|free sample|money[- ]back guarantee)\b/i,
	/\b(?:sleep (?:better|patches?)|weight loss|keto|blood sugar|tinnitus|joint pain|hair loss)\b/i,
	/\b(?:home warranty|auto warranty|solar (?:rebate|incentive|panels?)|gutter guard|roof replacement|mold (?:could be )?hiding)\b/i,
	/\b(?:gift card|cash reward|stimulus|crypto giveaway|bitcoin profit)\b/i,
	/\b(?:click here to (?:claim|get|redeem|learn more)|unsubscribe here)\b/i,
];

/** Bare domains the recipient could be addressed at, from To and Cc. */
function recipientDomains(message: ParsedEmail): string[] {
	const result = new Set<string>();
	for (const part of `${message.toAddr ?? ""},${message.ccAddr ?? ""}`.split(",")) {
		const address = getEmailAddress(part).toLowerCase();
		const domain = address.includes("@") ? address.slice(address.lastIndexOf("@") + 1) : "";
		if (domain.includes(".")) result.add(registrableDomain(domain));
	}
	return [...result];
}

/** True when the text names `domain` as a site, not as part of an email address such as the recipient's own. */
function mentions(text: string, domain: string): boolean {
	const escaped = domain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return new RegExp(`(?<![\\w.@-])(?:www\\.)?${escaped}(?![\\w-])`, "i").test(text);
}

/**
 * Cold outreach selling search or traffic services for the recipient's own site, plus first-contact
 * consumer affiliate/promo blasts. Deliberately guarded: only fires for first-contact senders on
 * non-reply threads without List-Unsubscribe.
 */
export function analyzeSolicitation(message: ParsedEmail, prepared: PreparedSpamContent, options: { firstContact: boolean; hasUnsubscribe: boolean }): SpamSignal[] {
	if (!options.firstContact || options.hasUnsubscribe || message.inReplyTo || message.references.length > 0) return [];
	const signals: SpamSignal[] = [];
	const text = prepared.visibleText;
	const subjectAndBody = `${message.subject ?? ""}\n${text}`;

	// 1. Existing B2B SEO / traffic cold outreach check
	if (recipientDomains(message).some((domain) => mentions(text, domain)) && PITCH_PATTERNS.filter((pattern) => pattern.test(text)).length >= 2) {
		signals.push({ id: "unsolicited_solicitation", score: SPAM_WEIGHTS.content.coldSolicitation, reason: "First-time sender is pitching search or traffic services for your own website" });
	}

	// 2. Consumer affiliate / promo spam check (requires 2+ promo patterns, or 1 pattern + mismatched To/Cc)
	const promoHits = CONSUMER_PROMO_PATTERNS.filter((pattern) => pattern.test(subjectAndBody)).length;
	const hasMismatchTo = !recipientDomains(message).some((domain) =>
		`${message.envelopeTo ?? ""}`.toLowerCase().includes(domain)
	);

	if (promoHits >= 2 || (promoHits >= 1 && hasMismatchTo)) {
		signals.push({
			id: "consumer_promo_blast",
			score: SPAM_WEIGHTS.content.coldSolicitation,
			reason: "First-time sender sent an unsolicited consumer promotion or affiliate advertisement",
		});
	}

	return signals;
}
