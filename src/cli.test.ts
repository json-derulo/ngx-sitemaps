import { describe, it, expect } from "vitest";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const CLI = fileURLToPath(new URL("./cli.ts", import.meta.url));

describe("cli smoke tests", () => {
	it("prints version with --version", async () => {
		const { stdout } = await execFileAsync("tsx", [CLI, "--version"]);
		expect(stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/);
	});

	it("prints help with --help", async () => {
		const { stdout } = await execFileAsync("tsx", [CLI, "--help"]);
		expect(stdout).toContain("ngx-sitemaps");
		expect(stdout).toContain("base-url");
	});

	it("updates a custom config and uses it when generating the sitemap", async () => {
		const cwd = await mkdtemp(path.join(tmpdir(), "ngx-sitemaps-cli-"));
		try {
			const browserDir = path.join(cwd, "dist", "my-app", "browser");
			await mkdir(browserDir, { recursive: true });
			await writeFile(
				path.join(cwd, "dist", "my-app", "prerendered-routes.json"),
				JSON.stringify({ routes: { "/about": {}, "/contact": {}, "/private": {} } }),
			);
			const config = {
				excludedPaths: ["/private"],
				routes: { "/about": { lastmod: "2025-01-15", priority: 0, changefreq: "monthly" } },
			};
			await writeFile(path.join(cwd, "custom.jsonc"), JSON.stringify(config));

			await execFileAsync("tsx", [CLI, "config", "-p", "my-app", "-o", "custom.jsonc"], { cwd });
			expect(JSON.parse(await readFile(path.join(cwd, "custom.jsonc"), "utf-8"))).toEqual({
				excludedPaths: config.excludedPaths,
				routes: { ...config.routes, "/contact": { lastmod: null, priority: null, changefreq: null } },
			});

			await execFileAsync(
				"tsx",
				[CLI, "https://example.com", "-p", "my-app", "--config", "custom.jsonc", "--trailing-slash"],
				{ cwd },
			);
			const xml = await readFile(path.join(browserDir, "sitemap.xml"), "utf-8");
			expect(xml).toContain("<loc>https://example.com/about/</loc>");
			expect(xml).toContain("<lastmod>2025-01-15</lastmod>");
			expect(xml).toContain("<priority>0</priority>");
			expect(xml).toContain("<changefreq>monthly</changefreq>");
			expect(xml).toContain("<loc>https://example.com/contact/</loc>");
			expect(xml).not.toContain("/private");
		} finally {
			await rm(cwd, { recursive: true, force: true });
		}
	});
});
