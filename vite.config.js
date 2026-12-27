// Resolve only the icons used in this project when building on synced drives.
const icons = {
  name: "lucide-direct-imports",
  enforce: "pre",
  transform(code, id) {
    if (!id.includes("/src/") || !id.match(/\.tsx?$/)) return;
    return code.replace(
      /import\s*\{([^{}]+)\}\s*from\s*['"]lucide-react['"]/g,
      (_, names) =>
        names
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((name) => {
            const file = name
              .replace(/([a-z])([A-Z0-9])/g, "$1-$2")
              .toLowerCase();
            return (
              "import " +
              name +
              ' from "lucide-react/dist/esm/icons/' +
              file +
              '.js";'
            );
          })
          .join("\n"),
    );
  },
};
export default {
  base: "./",
  plugins: [icons],
  build: { chunkSizeWarningLimit: 850 },
};
