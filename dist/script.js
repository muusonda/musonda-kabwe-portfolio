const menuTrigger = document.querySelector(".menu-trigger");
const menuClose = document.querySelector(".menu-close");
const siteMenu = document.querySelector("#site-menu");
const archiveDialog = document.querySelector(".archive-dialog");
const archiveOpeners = document.querySelectorAll("[data-open-archive]");
const archiveClose = document.querySelector(".archive-close");
const archiveGrid = document.querySelector(".archive-grid, [data-archive-page]");
const projectScroller = document.querySelector(".project-page .project-main");
const ARCHIVE_CATEGORY_ORDER = [
  "Brand & Campaign",
  "Editorial & Publishing",
  "Portraits & Music",
  "Culture & Identity",
  "Entertainment & Narrative",
  "Uncategorised",
];

let archiveLoaded = false;
let projectExperienceReady = false;

function trackPortfolioEvent(name, parameters = {}) {
  if (typeof window.gtag === "function") window.gtag("event", name, parameters);
  window.dispatchEvent(new CustomEvent("portfolio:analytics", { detail: { name, ...parameters } }));
}

function createProjectLightbox() {
  const dialog = document.createElement("dialog");
  dialog.className = "project-lightbox";
  dialog.setAttribute("aria-label", "Enlarged project artwork");

  const close = document.createElement("button");
  close.type = "button";
  close.className = "project-overlay-close";
  close.innerHTML = '<span aria-hidden="true">×</span><span class="sr-only">Close enlarged artwork</span>';

  const image = document.createElement("img");
  image.alt = "";
  dialog.append(close, image);

  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  return { dialog, image };
}

function createProjectDescription(main) {
  const story = main.querySelector(".project-intro__story");
  const sections = [...main.querySelectorAll(".project-section")];
  if (!story && !sections.length) return;

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "project-description-tab";
  trigger.innerHTML = '<span>Project description</span><strong aria-hidden="true">+</strong>';
  trigger.setAttribute("aria-haspopup", "dialog");

  const dialog = document.createElement("dialog");
  dialog.className = "project-description-dialog";
  dialog.setAttribute("aria-labelledby", "project-description-title");
  const panel = document.createElement("div");
  panel.className = "project-description-dialog__panel";
  const header = document.createElement("header");
  const eyebrow = document.createElement("p");
  eyebrow.className = "project-kicker";
  eyebrow.textContent = "Project description";
  const title = document.createElement("h2");
  title.id = "project-description-title";
  title.textContent = main.querySelector("h1")?.textContent || "Project";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "project-overlay-close";
  close.innerHTML = '<span aria-hidden="true">×</span><span class="sr-only">Close project description</span>';
  header.append(eyebrow, title, close);

  const content = document.createElement("div");
  content.className = "project-description-dialog__content";
  if (story) content.append(story);
  sections.forEach((section) => content.append(section));
  panel.append(header, content);
  dialog.append(panel);

  trigger.addEventListener("click", () => {
    dialog.showModal();
    trackPortfolioEvent("project_description_open", { project: title.textContent });
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.body.append(trigger, dialog);
}

function initializeProjectExperience() {
  if (!projectScroller || projectExperienceReady) return;
  const frames = [...projectScroller.querySelectorAll(".project-frame")];
  if (!frames.length) return;
  projectExperienceReady = true;

  const intro = projectScroller.querySelector(".project-intro");
  const gallery = document.createElement("section");
  gallery.className = `project-gallery project-gallery--${frames.length === 1 ? "single" : frames.length === 2 ? "pair" : "multi"}`;
  gallery.setAttribute("aria-label", "Project artwork gallery");
  const lightbox = createProjectLightbox();

  frames.forEach((frame, index) => {
    const image = frame.querySelector("img");
    if (!image) return;
    frame.tabIndex = 0;
    frame.setAttribute("role", "button");
    frame.setAttribute("aria-label", `Enlarge artwork ${index + 1}`);
    const openArtwork = () => {
      lightbox.image.src = image.dataset.fullSrc || image.currentSrc || image.src;
      lightbox.image.alt = image.alt;
      lightbox.dialog.showModal();
      lightbox.dialog.querySelector("button").focus();
      trackPortfolioEvent("project_artwork_enlarge", { artwork_index: index + 1, artwork_total: frames.length });
    };
    frame.addEventListener("click", openArtwork);
    frame.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openArtwork();
    });
    gallery.append(frame);
  });

  if (intro) intro.after(gallery);
  else projectScroller.prepend(gallery);
  projectScroller.querySelectorAll(".project-pair, .project-details").forEach((group) => {
    if (!group.querySelector(".project-frame")) group.remove();
  });
  createProjectDescription(projectScroller);
  document.body.classList.add("is-project-enhanced");
}

document.addEventListener("project:ready", initializeProjectExperience);
if (projectScroller && !projectScroller.matches("[data-project-template]")) {
  initializeProjectExperience();
} else if (projectScroller?.dataset.projectReady === "true") {
  initializeProjectExperience();
}

function setMenu(open) {
  if (!siteMenu || !menuTrigger || !menuClose) return;

  siteMenu.classList.toggle("is-open", open);
  siteMenu.setAttribute("aria-hidden", String(!open));
  menuTrigger.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("menu-open", open);

  if (open) {
    menuClose.focus();
  } else {
    menuTrigger.focus();
  }
}

menuTrigger?.addEventListener("click", () => setMenu(true));
menuClose?.addEventListener("click", () => setMenu(false));

siteMenu?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

async function loadArchive() {
  if (archiveLoaded || !archiveGrid) return;

  try {
    const library = typeof loadProjectLibrary === "function"
      ? await loadProjectLibrary()
      : [];
    if (!Array.isArray(library)) throw new Error("Project library is unavailable");
    const projects = library.filter(
      (project) => project && (project.status || "published") !== "draft",
    );
    const fragment = document.createDocumentFragment();
    const grouped = new Map();
    projects.forEach((project) => {
      const category = project.category || "Uncategorised";
      if (!grouped.has(category)) grouped.set(category, []);
      grouped.get(category).push(project);
    });

    const categories = [
      ...ARCHIVE_CATEGORY_ORDER.filter((category) => grouped.has(category)),
      ...[...grouped.keys()].filter((category) => !ARCHIVE_CATEGORY_ORDER.includes(category)),
    ];

    categories.forEach((category) => {
      const group = document.createElement("section");
      group.className = "archive-group";
      const heading = document.createElement("div");
      heading.className = "archive-group__heading";
      const title = document.createElement("h3");
      const categoryLink = document.createElement("a");
      categoryLink.href = `work/category/${category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}/`;
      categoryLink.textContent = category;
      title.append(categoryLink);
      const count = document.createElement("span");
      count.textContent = `${grouped.get(category).length} project${grouped.get(category).length === 1 ? "" : "s"}`;
      const groupGrid = document.createElement("div");
      groupGrid.className = "archive-group__list";
      heading.append(title, count);
      group.append(heading, groupGrid);

      grouped.get(category).forEach((project, projectIndex) => {
        const item = document.createElement("article");
        item.className = "archive-project";

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "archive-project__trigger";
        const panelId = `archive-${project.slug || `${category}-${projectIndex}`}`
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, "-");
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("aria-controls", panelId);

        const number = document.createElement("span");
        number.className = "archive-project__number";
        number.textContent = String(projectIndex + 1).padStart(2, "0");
        const projectTitle = document.createElement("span");
        projectTitle.className = "archive-project__title";
        projectTitle.textContent = project.title;
        const toggle = document.createElement("span");
        toggle.className = "archive-project__toggle";
        toggle.setAttribute("aria-hidden", "true");
        toggle.textContent = "+";
        trigger.append(number, projectTitle, toggle);

        const panel = document.createElement("div");
        panel.id = panelId;
        panel.className = "archive-project__panel";
        panel.setAttribute("aria-hidden", "true");
        panel.inert = true;
        const panelInner = document.createElement("div");
        panelInner.className = "archive-project__panel-inner";
        const projectLink = document.createElement("a");
        projectLink.className = "archive-project__preview";
        const projectUrl = typeof projectHref === "function"
          ? projectHref(project)
          : (project.href || `project.html?slug=${encodeURIComponent(project.slug)}`);
        projectLink.href = projectUrl;
        if (/^https?:\/\//.test(projectUrl)) {
          projectLink.target = "_blank";
          projectLink.rel = "noreferrer";
        }

        const imageWrap = document.createElement("span");
        imageWrap.className = "archive-project__image";
        const image = document.createElement("img");
        if (typeof applyCoverImage === "function") {
          applyCoverImage(image, project, "(max-width: 620px) 90vw, 45vw");
        } else {
          image.src = project.thumbnail || project.cover || project.images?.[0]?.src;
        }
        image.alt = `${project.title} project cover`;
        image.loading = "lazy";
        image.decoding = "async";
        const linkLabel = document.createElement("span");
        linkLabel.className = "archive-project__link-label";
        linkLabel.textContent = "View project ↗";

        imageWrap.append(image);
        projectLink.append(imageWrap, linkLabel);
        panelInner.append(projectLink);
        panel.append(panelInner);
        item.append(trigger, panel);

        trigger.addEventListener("click", () => {
          const willOpen = trigger.getAttribute("aria-expanded") !== "true";
          archiveGrid.querySelectorAll(".archive-project.is-open").forEach((openItem) => {
            if (openItem === item) return;
            openItem.classList.remove("is-open");
            openItem.querySelector(".archive-project__trigger")?.setAttribute("aria-expanded", "false");
            const openPanel = openItem.querySelector(".archive-project__panel");
            openPanel?.setAttribute("aria-hidden", "true");
            if (openPanel) openPanel.inert = true;
            const openToggle = openItem.querySelector(".archive-project__toggle");
            if (openToggle) openToggle.textContent = "+";
          });
          item.classList.toggle("is-open", willOpen);
          trigger.setAttribute("aria-expanded", String(willOpen));
          panel.setAttribute("aria-hidden", String(!willOpen));
          panel.inert = !willOpen;
          toggle.textContent = willOpen ? "−" : "+";
          if (willOpen) trackPortfolioEvent("archive_project_expand", { project: project.title, category });
        });

        groupGrid.append(item);
      });
      fragment.append(group);
    });

    archiveGrid.replaceChildren(fragment);
    archiveLoaded = true;
  } catch (archiveError) {
    console.error("The work archive could not be assembled", archiveError);
    const error = document.createElement("p");
    error.className = "archive-error";
    error.textContent = "The work archive could not be loaded. Please refresh and try again.";
    archiveGrid.replaceChildren(error);
  }
}

archiveOpeners.forEach((opener) => {
  opener.addEventListener("click", async () => {
    if (!archiveDialog || !archiveClose) return;

    archiveDialog.showModal();
    await loadArchive();
    archiveClose.focus();
  });
});

archiveClose?.addEventListener("click", () => archiveDialog?.close());

archiveDialog?.addEventListener("click", (event) => {
  if (event.target === archiveDialog) archiveDialog.close();
});

if (document.querySelector("[data-archive-page]")) loadArchive();

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && siteMenu?.classList.contains("is-open")) {
    event.preventDefault();
    setMenu(false);
  }
});
