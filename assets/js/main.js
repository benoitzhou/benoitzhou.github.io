document.addEventListener('DOMContentLoaded', () => {
    setupEmail();
    setupExternalLinks();
});

function setupEmail() {
    const emailSpan = document.getElementById('email');
    if (emailSpan) {
        const user = 'benoitzhou.contact';
        const domain = 'gmail.com'; // Use actual domain for aria-label
        const displayDomain = 'gmail [dot] com'; // Obfuscated domain for display

        emailSpan.innerHTML = `<i>${user} [at] ${displayDomain}</i>`;
        emailSpan.setAttribute('aria-label', `Email: ${user}@${domain}`);
    }
}

function setupExternalLinks() {
    document.querySelectorAll('a[href^="http"], a[href$=".pdf"]').forEach(link => {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
    });
}
