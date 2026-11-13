/**
 * Follow-up messages that "Copy message" puts on your clipboard. You can edit
 * them in Settings; `{placeholders}` are filled in per action.
 */
export const TEMPLATE_KEYS = ["ask", "pr"] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];
export type Templates = Record<TemplateKey, string>;

export const DEFAULT_TEMPLATES: Templates = {
  ask: "Hi again! Just following up on my message about {title}. Is this something you'd like help with? If someone else is better to ask, I'm happy to check with them.",
  pr: "Hi! Whenever you have a moment, could you take a look at #{pr} ({title})? I've addressed the earlier feedback and CI is green. Happy to change anything. Thanks!",
};

export const TEMPLATE_INFO: Record<TemplateKey, { label: string; hint: string; placeholders: string[] }> = {
  ask: { label: "Follow up on an ask", hint: "Sent when a maintainer hasn't replied to your first message.", placeholders: ["title"] },
  pr: { label: "Ask for a PR review", hint: "Sent when a PR has waited longer than the repo usually takes.", placeholders: ["pr", "title"] },
};

/** Replace `{name}` with its value. Unknown placeholders are left as written. */
export function fillTemplate(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

export const MAX_TEMPLATE_LENGTH = 1000;
export const templateSettingKey = (key: TemplateKey) => `template.${key}`;
