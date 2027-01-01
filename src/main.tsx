import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";

import App from "./App.tsx";
import { ApiKeyGatewayProvider } from "./contexts/ApiKeyGatewayContext";
import { AppAccessGatewayProvider } from "./contexts/AppAccessGatewayContext";
import { AuthProvider } from "./contexts/AuthContext";
import { CompanyGatewayProvider } from "./contexts/CompanyGatewayContext";
import { CompanySourceProvider } from "./contexts/CompanySourceContext";
import { ScreenerSourceProvider } from "./contexts/ScreenerSourceContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { UsageGatewayProvider } from "./contexts/UsageGatewayContext";
import { loadPagesAhead } from "./lib/pages/loadPagesAhead";
import "./index.css";

/** Waits for the first use of the site once the first page is there, so its code comes first. */
function PagesAhead() {
	useEffect(() => loadPagesAhead(), []);
	return null;
}

const rootElement = document.getElementById("root");
if (!rootElement) {
	throw new Error('Root element with id "root" not found in the HTML.');
}
createRoot(rootElement).render(
	<StrictMode>
		<ThemeProvider>
			<AuthProvider>
				<ApiKeyGatewayProvider>
					<UsageGatewayProvider>
						<CompanyGatewayProvider>
							<CompanySourceProvider>
								<ScreenerSourceProvider>
									<BrowserRouter>
										<AppAccessGatewayProvider>
											<App />
											<PagesAhead />
										</AppAccessGatewayProvider>
									</BrowserRouter>
								</ScreenerSourceProvider>
							</CompanySourceProvider>
						</CompanyGatewayProvider>
					</UsageGatewayProvider>
				</ApiKeyGatewayProvider>
			</AuthProvider>
		</ThemeProvider>
	</StrictMode>,
);
