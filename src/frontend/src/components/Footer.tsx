import { SiDiscord, SiGithub, SiX } from "react-icons/si";

export default function Footer() {
  const year = new Date().getFullYear();
  const hostname = encodeURIComponent(window.location.hostname);

  const footerLinks = [
    "About",
    "Terms",
    "Privacy",
    "Support",
    "Contact",
    "Status",
  ];

  return (
    <footer className="border-t border-border bg-card mt-16">
      <div className="max-w-[1120px] mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <img
            src="/assets/generated/aira-logo-transparent.dim_80x80.png"
            alt="Aira"
            className="w-6 h-6"
          />
          <span className="font-bold gradient-text">Aira</span>
          <span className="text-muted-foreground text-sm ml-2">
            &copy; {year}.{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${hostname}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              Built with &hearts; using caffeine.ai
            </a>
          </span>
        </div>

        <nav className="flex items-center gap-4 text-sm text-muted-foreground">
          {footerLinks.map((link) => (
            <a
              key={link}
              href={`https://caffeine.ai/${link.toLowerCase()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              {link}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <SiGithub className="w-5 h-5" />
          </a>
          <a
            href="https://x.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <SiX className="w-5 h-5" />
          </a>
          <a
            href="https://discord.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <SiDiscord className="w-5 h-5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
