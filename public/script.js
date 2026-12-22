
const API_BASE = "/api";

let articles = [];
let isKannada = false;

const grid = document.getElementById("articleGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const emptyState = document.getElementById("emptyState");

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

// LOAD PUBLISHED ARTICLES FROM CLOUDFLARE
async function loadArticles() {
  grid.replaceChildren();

  const loading = createElement("p", "", "Loading articles...");
  grid.appendChild(loading);

  try {
    const response = await fetch(API_BASE + "/articles", {
      credentials: "same-origin"
    });

    if (!response.ok) {
      throw new Error("Unable to load articles.");
    }

    const data = await response.json();

    articles = Array.isArray(data.articles)
      ? data.articles
      : [];

    updateCategoryOptions();
    renderArticles();

  } catch (error) {
    grid.replaceChildren();

    const errorMessage = createElement(
      "p",
      "",
      "Unable to load articles. Please try again later."
    );

    grid.appendChild(errorMessage);
    emptyState.hidden = true;

    console.error(error);
  }
}

// ADD DATABASE CATEGORIES TO FILTER
function updateCategoryOptions() {
  const existing = new Set(
    Array.from(categoryFilter.options).map(option => option.value)
  );

  const categories = [
    ...new Set(articles.map(article => article.category).filter(Boolean))
  ];

  categories.forEach(category => {
    if (!existing.has(category)) {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categoryFilter.appendChild(option);
    }
  });
}

// RENDER ARTICLES
function renderArticles() {
  grid.replaceChildren();

  const query = searchInput.value.trim().toLowerCase();
  const selectedCategory = categoryFilter.value;

  const filtered = articles.filter(article => {
    const title = article.title || "";
    const description = article.seo_description || "";
    const category = article.category || "";
    const content = article.content || "";

    const matchesCategory =
      selectedCategory === "all" ||
      category === selectedCategory;

    const matchesSearch =
      title.toLowerCase().includes(query) ||
      description.toLowerCase().includes(query) ||
      category.toLowerCase().includes(query) ||
      content.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  filtered.forEach(article => {
    const card = createElement("article", "article-card");

    // FEATURED IMAGE
    if (article.image_url) {
      const image = document.createElement("img");
      image.className = "article-image";
      image.src = article.image_url;
      image.alt = article.title || "Article image";
      image.loading = "lazy";

      card.appendChild(image);
    } else {
      const visual = createElement(
        "div",
        "article-visual",
        "MR"
      );

      card.appendChild(visual);
    }

    const content = createElement("div", "article-content");

    const category = createElement(
      "span",
      "article-category",
      article.category || "News"
    );

    const heading = createElement(
      "h3",
      "",
      article.title || "Untitled Article"
    );

    const description = createElement(
      "p",
      "",
      article.seo_description || ""
    );

    content.append(category, heading, description);

    // READ MORE CONTENT
    const details = document.createElement("details");

    const summary = createElement(
      "summary",
      "read-link",
      "Read more →"
    );

    const fullContent = createElement(
      "div",
      "full-article-content"
    );

    const paragraphs = (article.content || "")
      .split(/\n+/)
      .filter(paragraph => paragraph.trim());

    paragraphs.forEach(paragraph => {
      fullContent.appendChild(
        createElement("p", "", paragraph.trim())
      );
    });

    details.append(summary, fullContent);
    content.appendChild(details);

    card.appendChild(content);
    grid.appendChild(card);
  });

  emptyState.hidden = filtered.length !== 0;

  if (filtered.length === 0) {
    emptyState.textContent = articles.length === 0
      ? "No published articles available yet."
      : "No articles match your search. Try another keyword.";
  }
}

// SEARCH
searchInput.addEventListener("input", renderArticles);

// CATEGORY FILTER
categoryFilter.addEventListener("change", renderArticles);

// CATEGORY CARDS
document.querySelectorAll(".category-card").forEach(card => {
  card.addEventListener("click", () => {
    categoryFilter.value = card.dataset.category;
    renderArticles();

    document.getElementById("articles").scrollIntoView({
      behavior: "smooth"
    });
  });
});

// LANGUAGE TOGGLE
document.getElementById("languageToggle")
  .addEventListener("click", () => {

    isKannada = !isKannada;

    document.querySelectorAll("[data-en][data-kn]")
      .forEach(element => {
        element.innerHTML = isKannada
          ? element.dataset.kn
          : element.dataset.en;
      });

    document.getElementById("languageToggle").textContent =
      isKannada ? "English" : "ಕನ್ನಡ";
  });

// MOBILE NAVIGATION
document.getElementById("menuToggle")
  .addEventListener("click", () => {
    document.getElementById("mainNav")
      .classList.toggle("open");
  });

document.querySelectorAll("#mainNav a")
  .forEach(link => {
    link.addEventListener("click", () => {
      document.getElementById("mainNav")
        .classList.remove("open");
    });
  });

// CURRENT YEAR
document.getElementById("year").textContent =
  new Date().getFullYear();

// START WEBSITE
loadArticles();
