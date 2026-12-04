let projectLibrary = [];

const PROJECT_CATEGORY_ORDER = [
  "Brand & Campaign",
  "Editorial & Publishing",
  "Portraits & Music",
  "Culture & Identity",
  "Entertainment & Narrative",
  "Uncategorised",
];

// The homepage follows the project sequence and cover artwork from the supplied
// Clearly African reference page. The full archive remains available in All Work.
const HOMEPAGE_PROJECT_ORDER = [
  { slug: "jazzy-gifs", title: "Jazzy Gifs", category: "Portraits & Music", href: "work/jazzy-gifs/" },
  { slug: "freedom-day", title: "Freedom Day", category: "Culture & Identity", href: "work/freedom-day/" },
  { slug: "loc-journey" },
  { slug: "terra-incognita" },
  { slug: "shutterstock-create-fund" },
  { slug: "the-lord-of-the-rings-the-rings-of-power" },
  { slug: "andre-3000" },
  { slug: "tekno" },
  { slug: "amazulu-icons" },
  { slug: "africa-month-portraits" },
  { slug: "shield-t-shirt-graphic" },
  { slug: "wizkid" },
  { slug: "ke-december", title: "Go Daddy", category: "Brand & Campaign", href: "work/go-daddy-stickers/" },
  { slug: "moya-editorial" },
  { slug: "no-love-lost" },
];

const HOMEPAGE_COVER_OVERRIDES = {
  "jazzy-gifs": "assets/projects/jazzy-gifs/01-jazzy-gifs.gif",
  "freedom-day": "assets/projects/freedom-day/01-freedom-day.png",
  "loc-journey": "assets/homepage-reference/loc-journey.gif",
  "terra-incognita": "assets/homepage-reference/terra-incognita.jpg",
  "shutterstock-create-fund": "assets/projects/shutterstock-create-fund/13-0feb40220005677-696b96d9bc2eb.jpg",
  "the-lord-of-the-rings-the-rings-of-power": "assets/projects/the-lord-of-the-rings-the-rings-of-power/12-066aea150853087-696b96e044d97.png",
  "andre-3000": "assets/projects/andre-3000/09-8df17c205335819-696b96da176e9.png",
  "tekno": "assets/projects/tekno/11-caf7d2104316747-696b96dd21b90.jpg",
  "amazulu-icons": "assets/homepage-reference/amazulu-icons.jpg",
  "africa-month-portraits": "assets/projects/africa-month-portraits/10-7b070e226197395-696b96db06f12.jpg",
  "shield-t-shirt-graphic": "assets/homepage-reference/shield-t-shirt-graphic.png",
  "wizkid": "assets/projects/wizkid/12-1036f5111192153-696b96ddc32c2.png",
  "ke-december": "assets/projects/go-daddy-stickers/01-cce170110315365-696b96de3b0e5.png",
  "moya-editorial": "assets/projects/moya-editorial/03-e32b1c134757919-696b96dd125ed.jpg",
  "no-love-lost": "assets/projects/no-love-lost/10-d4ee40120668169-696b96d7adba2.jpg",
};

function sortProjectsByCategory(projects) {
  return projects
    .map((project, index) => ({ project, index }))
    .sort((left, right) => {
      const leftCategory = PROJECT_CATEGORY_ORDER.indexOf(left.project.category);
      const rightCategory = PROJECT_CATEGORY_ORDER.indexOf(right.project.category);
      const leftRank = leftCategory < 0 ? PROJECT_CATEGORY_ORDER.length : leftCategory;
      const rightRank = rightCategory < 0 ? PROJECT_CATEGORY_ORDER.length : rightCategory;
      return leftRank - rightRank || left.index - right.index;
    })
    .map(({ project }) => project);
}

async function loadProjectLibrary() {
  if (projectLibrary.length) return projectLibrary;

  // Opening the static site directly from Chrome's file:// URL blocks fetch()
  // for JSON files. The public build also emits this inline fallback so the
  // archive remains complete without requiring a local web server.
  if (Array.isArray(window.__PROJECT_LIBRARY__)) {
    projectLibrary = window.__PROJECT_LIBRARY__;
    return projectLibrary;
  }

  const response = await fetch("project-library.public.json", { cache: "no-store" });
  if (!response.ok) throw new Error("Project library could not be loaded");
  projectLibrary = await response.json();
  return projectLibrary;
}

function projectHref(project) {
  const href = project.href || `project.html?slug=${encodeURIComponent(project.slug)}`;
  // Explicitly address the page file so links work when the portfolio is
  // opened directly from Chrome as file:// (directory URLs show an index).
  return href.endsWith("/") ? `${href}index.html` : href;
}

function setPageMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement(selector.startsWith("link") ? "link" : "meta");
    const match = selector.match(/\[([^=]+)="([^"]+)"\]/);
    if (match) element.setAttribute(match[1], match[2]);
    document.head.append(element);
  }
  element.setAttribute(attribute, value);
}

function updateProjectMetadata(project) {
  const canonical = `https://musondakabwe.com/work/${encodeURIComponent(project.slug)}/`;
  const description = project.lede || `${project.title}, a selected project.`;
  const image = new URL(project.thumbnail || project.cover || project.images?.[0]?.src, window.location.href).href;
  setPageMeta('link[rel="canonical"]', "href", canonical);
  setPageMeta('meta[property="og:title"]', "content", `${project.title} — Musonda Kabwe`);
  setPageMeta('meta[property="og:description"]', "content", description);
  setPageMeta('meta[property="og:type"]', "content", "article");
  setPageMeta('meta[property="og:url"]', "content", canonical);
  setPageMeta('meta[property="og:image"]', "content", image);
  setPageMeta('meta[name="twitter:card"]', "content", "summary_large_image");
}

function projectHasCustomCover(project) {
  if (!project.cover) return false;
  const filename = project.cover.split("/").pop() || "";
  return filename.startsWith("cover-")
    || !(project.images || []).some((image) => image.src === project.cover);
}

function applyCoverImage(image, project, sizes) {
  const cover = project.coverImage;
  if (cover) {
    image.width = cover.width;
    image.height = cover.height;
    image.sizes = sizes || cover.sizes;
    image.srcset = cover.srcset;
    image.src = cover.src;
  } else {
    image.src = project.thumbnail || project.cover || project.images?.[0]?.src;
  }
}

function buildArtworkFigure(project, artwork, index) {
  const figure = document.createElement("figure");
  figure.className = "project-wide project-frame project-cover project-artwork";

  const image = document.createElement("img");
  image.src = artwork.src;
  image.alt = artwork.alt || `${project.title} artwork by Musonda Kabwe`;
  image.loading = index === 0 ? "eager" : "lazy";
  image.decoding = "async";

  const caption = document.createElement("figcaption");
  const number = document.createElement("span");
  const label = document.createElement("span");
  number.textContent = String(index + 1).padStart(2, "0");
  label.textContent = artwork.caption || project.title;
  caption.append(number, label);
  figure.append(image, caption);
  return figure;
}

async function populateProjectPage() {
  const page = document.querySelector("[data-project-template]");
  if (!page) return;

  try {
    const projects = await loadProjectLibrary();
    const slug = new URLSearchParams(window.location.search).get("slug");
    const foundIndex = projects.findIndex((project) => project.slug === slug);
    const index = foundIndex >= 0 ? foundIndex : 0;
    const project = projects[index];
    if (slug && !window.location.pathname.includes(`/work/${slug}/`)) {
      window.location.replace(projectHref(project));
      return;
    }
    const previous = projects[(index - 1 + projects.length) % projects.length];
    const next = projects[(index + 1) % projects.length];

    document.title = `${project.title} — Musonda Kabwe`;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", project.lede || `${project.title}, a selected project.`);
    updateProjectMetadata(project);

    page.querySelector("[data-project-title]").textContent = project.title;
    page.querySelector("[data-project-kicker]").textContent = project.kicker || "Selected work";
    page.querySelector("[data-project-category]").textContent =
      project.discipline || project.category || "Illustration";
    page.querySelector("[data-project-role]").textContent =
      project.role || "Illustration · Art direction";
    page.querySelector("[data-project-lede]").textContent =
      project.lede || "A selected work from this illustration portfolio.";

    const artwork = project.images?.length
      ? project.images
      : [{ src: project.cover, caption: project.title }];
    const marker = page.querySelector("[data-project-artwork-marker]");
    artwork.forEach((item, artworkIndex) => {
      marker.before(buildArtworkFigure(project, item, artworkIndex));
    });

    const previousLink = page.querySelector("[data-project-previous]");
    const nextLink = page.querySelector("[data-project-next]");
    previousLink.href = projectHref(previous);
    previousLink.querySelector("strong").textContent = previous.title;
    nextLink.href = projectHref(next);
    nextLink.querySelector("strong").textContent = next.title;
    page.setAttribute("aria-label", `${project.title} project story`);
    page.dataset.projectReady = "true";
    document.dispatchEvent(new CustomEvent("project:ready", { detail: { project } }));
  } catch (error) {
    console.error(error);
    page.querySelector("[data-project-title]").textContent = "Project unavailable";
  }
}

async function populateHomepage() {
  const grid = document.querySelector(".featured-grid");
  if (!grid || grid.dataset.prerendered === "true") return;

  try {
    const library = await loadProjectLibrary();
    const projectBySlug = new Map(library.map((project) => [project.slug, project]));
    const projects = HOMEPAGE_PROJECT_ORDER.map((referenceProject) => {
      const source = projectBySlug.get(referenceProject.slug);
      return {
        ...(source || {}),
        ...referenceProject,
        title: referenceProject.title || source?.title || referenceProject.slug,
        category: referenceProject.category || source?.category || "Uncategorised",
      };
    });
    const renderProjects = () => {
      const visible = projects;
      const columns = [[], [], []];
      visible.forEach((project, index) => columns[index % 3].push(project));
      const fragment = document.createDocumentFragment();

      columns.forEach((columnProjects, columnIndex) => {
        const column = document.createElement("div");
        column.className = `work-column work-column--${["one", "two", "three"][columnIndex]}`;

        columnProjects.forEach((project, cardIndex) => {
          const link = document.createElement("a");
          const cardShape = HOMEPAGE_COVER_OVERRIDES[project.slug]
            ? "auto"
            : projectHasCustomCover(project)
            ? project.shape || "square"
            : "auto";
          link.className = `project-card project-card--${cardShape}`;
          link.href = projectHref(project);
          link.dataset.category = project.category || "Uncategorised";
          link.style.setProperty(
            "--reveal-delay",
            `${60 + (cardIndex * 3 + columnIndex) * 45}ms`,
          );

          const image = document.createElement("img");
          image.src = HOMEPAGE_COVER_OVERRIDES[project.slug]
            || project.cover
            || project.thumbnail
            || project.images?.[0]?.src;
          image.alt = `${project.title} illustration`;
          image.loading = cardIndex > 1 ? "lazy" : "eager";
          image.decoding = "async";

          const caption = document.createElement("span");
          caption.className = "project-caption";
          const title = document.createElement("strong");
          title.textContent = project.title;
          const projectCategory = document.createElement("small");
          projectCategory.textContent = `${project.category || "Uncategorised"} · Selected work`;

          caption.append(title, projectCategory);
          link.append(image, caption);
          column.append(link);
        });
        fragment.append(column);
      });
      grid.replaceChildren(fragment);
    };

    renderProjects();
  } catch (error) {
    console.error(error);
  }
}

populateHomepage();
populateProjectPage();
