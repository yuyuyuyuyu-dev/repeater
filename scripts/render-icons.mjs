import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const root = join(import.meta.dirname, "..");
const resources = join(root, "webApp", "src", "webMain", "resources");
const iconSizes = [72, 96, 128, 144, 152, 192, 384, 512];
const faviconSizes = [16, 32, 48, 64];
const faviconCornerRadius = 96;

const icon = readFileSync(join(root, "icon.svg"), "utf8");
const favicon = roundCorners(icon);

writeFileSync(join(resources, "favicon.svg"), favicon);
writeFileSync(
	join(resources, "favicon.ico"),
	ico(faviconSizes.map((size) => [size, png(favicon, size)])),
);
for (const size of iconSizes) {
	writeFileSync(
		join(resources, "icons", `icon-${size}x${size}.png`),
		png(icon, size),
	);
}

function roundCorners(svg) {
	const [, openingTag, body] = svg.match(/^(<svg[^>]*>)\n([\s\S]*)<\/svg>/);
	const title = body.match(/\t<title>.*<\/title>\n/)[0];
	const shapes = body.replace(title, "").replaceAll(/^\t/gm, "\t\t");
	const viewBox = openingTag.match(/viewBox="0 0 (\d+) (\d+)"/);

	return [
		`${openingTag}\n`,
		title,
		'\t<clipPath id="rounded-corners">\n',
		`\t\t<rect width="${viewBox[1]}" height="${viewBox[2]}" rx="${faviconCornerRadius}" />\n`,
		"\t</clipPath>\n",
		'\t<g clip-path="url(#rounded-corners)">\n',
		shapes,
		"\t</g>\n",
		"</svg>\n",
	].join("");
}

function png(svg, size) {
	return new Resvg(svg, { fitTo: { mode: "width", value: size } })
		.render()
		.asPng();
}

function ico(images) {
	const header = Buffer.alloc(6 + 16 * images.length);
	header.writeUInt16LE(0, 0);
	header.writeUInt16LE(1, 2);
	header.writeUInt16LE(images.length, 4);

	let offset = header.length;
	images.forEach(([size, data], index) => {
		const entry = 6 + 16 * index;
		header.writeUInt8(size, entry);
		header.writeUInt8(size, entry + 1);
		header.writeUInt16LE(1, entry + 4);
		header.writeUInt16LE(32, entry + 6);
		header.writeUInt32LE(data.length, entry + 8);
		header.writeUInt32LE(offset, entry + 12);
		offset += data.length;
	});

	return Buffer.concat([header, ...images.map(([, data]) => data)]);
}
