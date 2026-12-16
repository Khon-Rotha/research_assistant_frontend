import type enMessages from "../../messages/en.json";
import type { AppLocale } from "@/i18n/routing";

type Messages = typeof enMessages;

declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: Messages;
  }
}
