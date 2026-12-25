import extractImports from "postcss-modules-extract-imports";
import genericNames from "generic-names";
import localByDefault from "postcss-modules-local-by-default";
import modulesScope from "postcss-modules-scope";
import stringHash from "string-hash";
import values from "postcss-modules-values";

export const behaviours = {
	LOCAL: "local",
	GLOBAL: "global",
	PURE: "pure",
};

export function getDefaultPlugins({ behaviour, generateScopedName, exportGlobals }) {
	const scope = modulesScope({ generateScopedName, exportGlobals });

	const plugins = {
		[behaviours.LOCAL]: [values, localByDefault({ mode: "local" }), extractImports, scope],
		[behaviours.GLOBAL]: [values, localByDefault({ mode: "global" }), extractImports, scope],
		[behaviours.PURE]: [values, localByDefault({ mode: "pure" }), extractImports, scope],
	};

	return plugins[behaviour];
}

function isValidBehaviour(behaviour) {
	return (
		Object.keys(behaviours)
			.map((key) => behaviours[key])
			.indexOf(behaviour) > -1
	);
}

export function getDefaultScopeBehaviour(scopeBehaviour) {
	return scopeBehaviour && isValidBehaviour(scopeBehaviour) ? scopeBehaviour : behaviours.LOCAL;
}

function makeDefaultScopedNameGenerator(hashPrefix) {
	let hashedCss;
	let hash;
	let scopedNames;

	return function generateScopedNameDefault(name, filename, css) {
		// Called for every class occurrence in a file with the same css
		if (css !== hashedCss) {
			hashedCss = css;
			hash = stringHash(`${hashPrefix || ""}${css}`)
				.toString(36)
				.slice(0, 5);
			scopedNames = new Map();
		}

		if (!scopedNames.has(name)) {
			const i = css.indexOf(`.${name}`);
			const lineNumber = css.slice(0, i).split(/[\r\n]/).length;
			scopedNames.set(name, `_${name}_${hash}_${lineNumber}`);
		}

		return scopedNames.get(name);
	};
}

export function getScopedNameGenerator(generateScopedName, hashPrefix) {
	const scopedNameGenerator = generateScopedName || makeDefaultScopedNameGenerator(hashPrefix);

	if (typeof scopedNameGenerator === "function") {
		return scopedNameGenerator;
	}

	return genericNames(scopedNameGenerator, {
		context: process.cwd(),
		hashPrefix: hashPrefix,
	});
}

function isGlobalModule(globalModules, inputFile) {
	return globalModules.some((regex) => inputFile.match(regex));
}

export function getDefaultPluginsList(opts, inputFile) {
	const globalModules = opts.globalModulePaths || null;
	const exportGlobals = opts.exportGlobals || false;
	const generateScopedName = getScopedNameGenerator(opts.generateScopedName, opts.hashPrefix);
	const configuredBehaviour = getDefaultScopeBehaviour(opts.scopeBehaviour);
	const behaviour =
		globalModules && isGlobalModule(globalModules, inputFile)
			? behaviours.GLOBAL
			: configuredBehaviour;

	return getDefaultPlugins({ behaviour, generateScopedName, exportGlobals });
}
