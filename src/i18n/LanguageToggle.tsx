import { useLocale } from "./LocaleContext";

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();
  const groupLabel = locale === "vi" ? "Ngôn ngữ hiển thị" : "Display language";

  return (
    <div className="language-toggle" role="group" aria-label={groupLabel}>
      <button
        type="button"
        lang="en"
        className={locale === "en" ? "active" : ""}
        aria-label="English"
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
      <button
        type="button"
        lang="vi"
        className={locale === "vi" ? "active" : ""}
        aria-label="Tiếng Việt"
        aria-pressed={locale === "vi"}
        onClick={() => setLocale("vi")}
      >
        VI
      </button>
    </div>
  );
}
