/** The team's contact details, shown when a candidate leaves for the job board. Leave the email empty to hide them. */
export const contact = {
  email: "info@disruptivehiring.com",
  subject: "Resume to Interview",
};

/** Ways to start an email with the address filled in. An email-app link does nothing on computers with no email app set up, so webmail is offered too. */
export function emailChoices({ email, subject }: typeof contact) {
  const to = encodeURIComponent(email), about = encodeURIComponent(subject);
  return [
    { label: "Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${about}`, newTab: true },
    { label: "Outlook (work account)", href: `https://outlook.office.com/mail/deeplink/compose?to=${to}&subject=${about}`, newTab: true },
    { label: "My email app", href: `mailto:${email}?subject=${about}`, newTab: false },
  ];
}
