import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

// Fuera: API, backoffice (solo en español), archivos estáticos e internos de Next.
export const config = { matcher: ["/((?!api|backoffice|_next|_vercel|.*\\..*).*)"] };
