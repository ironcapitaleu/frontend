import { useState } from "react";

import { Building2, ExternalLink, Globe, Search, SearchX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export interface CompanyResult {
	symbol: string;
	name: string;
	description: string;
	sector: string;
	industry: string;
	marketCap: number;
	employees?: number;
	founded?: number;
	headquarters: string;
	website?: string;
}

const SAMPLE_COMPANIES: readonly CompanyResult[] = [
	{
		symbol: "BRK-B",
		name: "Berkshire Hathaway Inc.",
		description:
			"Berkshire Hathaway Inc. owns businesses in insurance, freight rail, energy, manufacturing, and retail.",
		sector: "Financial Services",
		industry: "Insurance - Diversified",
		marketCap: 1000000000000,
		founded: 1839,
		headquarters: "Omaha, Nebraska",
		website: "https://www.berkshirehathaway.com",
	},
	{
		symbol: "AAPL",
		name: "Apple Inc.",
		description:
			"Apple Inc. designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories worldwide.",
		sector: "Technology",
		industry: "Consumer Electronics",
		marketCap: 2900000000000,
		employees: 164000,
		founded: 1976,
		headquarters: "Cupertino, California",
		website: "https://www.apple.com",
	},
	{
		symbol: "TSLA",
		name: "Tesla, Inc.",
		description:
			"Tesla, Inc. designs, develops, manufactures, leases, and sells electric vehicles, and energy generation and storage systems.",
		sector: "Automotive",
		industry: "Auto Manufacturers",
		marketCap: 780000000000,
		employees: 127855,
		founded: 2003,
		headquarters: "Austin, Texas",
		website: "https://www.tesla.com",
	},
	{
		symbol: "NVDA",
		name: "NVIDIA Corporation",
		description:
			"NVIDIA Corporation operates as a computing company in the United States, Taiwan, China, Hong Kong, and internationally.",
		sector: "Technology",
		industry: "Semiconductors",
		marketCap: 1150000000000,
		employees: 26196,
		founded: 1993,
		headquarters: "Santa Clara, California",
		website: "https://www.nvidia.com",
	},
];

function formatNumber(num: number): string {
	if (num >= 1e12) return `${(num / 1e12).toFixed(2)}T`;
	if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
	if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
	if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
	return num.toLocaleString();
}

interface MetricProps {
	label: string;
	value: string;
}

function Metric({ label, value }: MetricProps) {
	return (
		<div>
			<p>{label}</p>
			<p>{value}</p>
		</div>
	);
}

interface NewsItemProps {
	title: string;
	summary: string;
	time: string;
}

function NewsItem({ title, summary, time }: NewsItemProps) {
	return (
		<div>
			<h4>{title}</h4>
			<p>{summary}</p>
			<span>{time}</span>
		</div>
	);
}

function CompanyDetails({ company }: { company: CompanyResult }) {
	return (
		<Card>
			<CardHeader>
				<div>
					<Badge variant="secondary">{company.symbol}</Badge>
					<CardTitle>{company.name}</CardTitle>
				</div>
				<CardDescription>{company.description}</CardDescription>
				<div>
					<Badge variant="outline">{company.sector}</Badge>
					<Badge variant="outline">{company.industry}</Badge>
				</div>
				{company.website && (
					<Button
						variant="outline"
						render={
							<a
								href={company.website}
								target="_blank"
								rel="noopener noreferrer"
								aria-label={`Visit ${company.name} website`}
							/>
						}
					>
						<Globe />
						Visit Website
						<ExternalLink />
					</Button>
				)}
			</CardHeader>
			<CardContent>
				<h3>Key Information</h3>
				<div>
					<Metric
						label="Market Cap"
						value={`$${formatNumber(company.marketCap)}`}
					/>
					<Metric label="Sector" value={company.sector} />
					<Metric label="Industry" value={company.industry} />
					{company.employees && (
						<Metric label="Employees" value={formatNumber(company.employees)} />
					)}
					{company.founded && (
						<Metric label="Founded" value={String(company.founded)} />
					)}
					<Metric label="Headquarters" value={company.headquarters} />
				</div>

				<div>
					<Card>
						<CardHeader>
							<CardTitle>
								<Building2 />
								Financial Highlights
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div>
								<span>Market Cap</span>
								<span>${formatNumber(company.marketCap)}</span>
							</div>
							<div>
								<span>Revenue (TTM)</span>
								<span>$394.3B</span>
							</div>
							<div>
								<span>Net Income (TTM)</span>
								<span>$97.0B</span>
							</div>
							<div>
								<span>P/E Ratio</span>
								<span>25.8</span>
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>Recent News</CardTitle>
						</CardHeader>
						<CardContent>
							<NewsItem
								title="Strong Q4 Earnings Beat Expectations"
								summary="Company reports record quarterly revenue..."
								time="2 hours ago"
							/>
							<Separator />
							<NewsItem
								title="New Product Launch Announcement"
								summary="CEO unveils next-generation technology..."
								time="1 day ago"
							/>
							<Separator />
							<NewsItem
								title="Analyst Upgrade to Buy Rating"
								summary="Major investment bank raises price target..."
								time="3 days ago"
							/>
						</CardContent>
					</Card>
				</div>
			</CardContent>
		</Card>
	);
}

function EmptyState({
	onQuickSearch,
}: {
	onQuickSearch: (term: string) => void;
}) {
	return (
		<div>
			<Search />
			<h3>Search for Companies</h3>
			<p>
				Enter a company name or stock symbol to get detailed company
				information, financial data, and recent news.
			</p>
			<div>
				<Button variant="outline" onClick={() => onQuickSearch("brk-b")}>
					Berkshire Hathaway
				</Button>
				<Button variant="outline" onClick={() => onQuickSearch("TSLA")}>
					Tesla
				</Button>
				<Button variant="outline" onClick={() => onQuickSearch("NVDA")}>
					NVIDIA
				</Button>
			</div>
		</div>
	);
}

function NoResultsState({ searchTerm }: { searchTerm: string }) {
	return (
		<div>
			<SearchX />
			<h3>No results found</h3>
			<p>
				No company found matching "{searchTerm}". Try searching for a different
				company name or symbol.
			</p>
		</div>
	);
}

interface CompanySearchProps {
	/**
	 * The company universe to search. Defaults to the built-in
	 * {@link SAMPLE_COMPANIES} placeholder; a real data source (or a test's fake
	 * dataset) is passed in so the search behaviour stays independent of the data
	 * it happens to show.
	 */
	companies?: readonly CompanyResult[];
}

function CompanySearch({ companies = SAMPLE_COMPANIES }: CompanySearchProps) {
	const [searchTerm, setSearchTerm] = useState("");
	const [selectedCompany, setSelectedCompany] = useState<CompanyResult | null>(
		null,
	);
	const [isSearching, setIsSearching] = useState(false);
	const [hasSearched, setHasSearched] = useState(false);

	const handleSearch = async () => {
		if (!searchTerm.trim()) return;

		setHasSearched(true);
		setIsSearching(true);
		await new Promise((resolve) => setTimeout(resolve, 500));

		const results = companies.filter(
			(company) =>
				company.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
				company.name.toLowerCase().includes(searchTerm.toLowerCase()),
		);

		setSelectedCompany(results[0] || null);
		setIsSearching(false);
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Enter") {
			handleSearch();
		}
	};

	const handleSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setSearchTerm(e.target.value);
		setHasSearched(false);
	};

	const handleQuickSearch = (term: string) => {
		setSearchTerm(term);
	};

	return (
		<main>
			<section>
				<h1>Company Search</h1>
				<p>Get comprehensive company information and analysis</p>
			</section>

			<Separator />

			<section>
				<div>
					<Input
						type="text"
						placeholder="Search by company name or symbol, such as berkshire or brk-b"
						value={searchTerm}
						onChange={handleSearchTermChange}
						onKeyDown={handleKeyDown}
					/>
					<Button
						onClick={handleSearch}
						disabled={isSearching || !searchTerm.trim()}
					>
						<Search />
						{isSearching ? "Searching..." : "Search"}
					</Button>
				</div>
			</section>

			{selectedCompany && (
				<section>
					<CompanyDetails company={selectedCompany} />
				</section>
			)}

			{hasSearched && !selectedCompany && searchTerm && !isSearching && (
				<section>
					<NoResultsState searchTerm={searchTerm} />
				</section>
			)}

			{!searchTerm && (
				<section>
					<EmptyState onQuickSearch={handleQuickSearch} />
				</section>
			)}
		</main>
	);
}

export default CompanySearch;
