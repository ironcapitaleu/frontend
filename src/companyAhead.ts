// The first script of a company page. It is small, so it runs long before the code of the app is there.
import { requestCompanyFilesAhead } from "./lib/company/requestCompanyFilesAhead";

requestCompanyFilesAhead(document, window.location.pathname);
