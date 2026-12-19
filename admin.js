
const API_BASE = "/api";

const form = document.getElementById("articleForm");
const titleInput = document.getElementById("title");
const slugInput = document.getElementById("slug");
const message = document.getElementById("message");
const articleList = document.getElementById("articleList");

let articles = [];
let currentStatus = "draft";

function makeSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

titleInput.addEventListener("input", () => {
  slugInput.value = makeSlug(titleInput.value);
});

function getArticle() {
  return {
    title: titleInput.value.trim(),
    slug: slugInput.value.trim(),
    category: document.getElementById("category").value,
    image: document.getElementById("image").value.trim(),
    seoDescription:
      document.getElementById("seoDescription").value.trim(),
    content: document.getElementById("content").value.trim(),
    status: currentStatus
  };
}

function updateStats() {
  document.getElementById("publishedCount").textContent =
    articles.filter(a => a.status === "published").length;

  document.getElementById("draftCount").textContent =
    articles.filter(a => a.status === "draft").length;
}

function renderArticles() {
  articleList.replaceChildren();

  if (articles.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No articles available yet.";
    articleList.appendChild(empty);
    return;
  }

  articles.forEach(article => {
    const item = document.createElement("div");
    item.style.padding = "14px";
    item.style.borderBottom = "1px solid #e2e8f0";

    const heading = document.createElement("strong");
    heading.textContent = article.title;

    const status = document.createElement("p");
    status.textContent = "Status: " + article.status;

    item.append(heading, status);
    articleList.appendChild(item);
  });
}

async function loadArticles() {
  try {
    const response = await fetch(API_BASE + "/articles", {
      credentials: "same-origin"
    });

    if (!response.ok) {
      throw new Error("API unavailable");
    }

    const data = await response.json();
    articles = Array.isArray(data.articles) ? data.articles : [];

    updateStats();
    renderArticles();
    message.textContent = "Articles loaded successfully.";
  } catch (error) {
    message.textContent =
      "Publishing backend is not connected yet.";
  }
}

async function saveArticle(status) {
  if (!form.reportValidity()) return;

  const article = getArticle();
  article.status = status;

  if (!article.slug || !article.content) {
    message.textContent = "Please complete the required fields.";
    return;
  }

  message.textContent = "Saving article...";

  try {
    const response = await fetch(API_BASE + "/articles", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(article)
    });

    if (!response.ok) {
      throw new Error("Save failed");
    }

    message.textContent =
      status === "published"
        ? "Article published successfully."
        : "Draft saved successfully.";

    form.reset();
    await loadArticles();

  } catch (error) {
    message.textContent =
      "Cannot save yet. Secure backend setup is pending.";
  }
}

document.getElementById("saveDraft")
  .addEventListener("click", () => saveArticle("draft"));

document.getElementById("publishArticle")
  .addEventListener("click", () => {
    message.textContent =
      "Publishing will be enabled after secure backend setup.";
  });

loadArticles();
