
const API_BASE = "/api";

const CLOUD_NAME = "utruqmrm";
const UPLOAD_PRESET = "maheshreddy_uploads";

const form = document.getElementById("articleForm");
const titleInput = document.getElementById("title");
const slugInput = document.getElementById("slug");
const message = document.getElementById("message");
const articleList = document.getElementById("articleList");

const imageFileInput = document.getElementById("imageFile");
const imageUrlInput = document.getElementById("image");
const uploadButton = document.getElementById("uploadImage");
const uploadMessage = document.getElementById("uploadMessage");

let articles = [];

function makeSlug(value) {
  return value.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

titleInput.addEventListener("input", () => {
  slugInput.value = makeSlug(titleInput.value);
});

// CLOUDINARY IMAGE UPLOAD
uploadButton.addEventListener("click", async () => {
  const file = imageFileInput.files[0];

  if (!file) {
    uploadMessage.textContent = "Please select an image first.";
    return;
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    uploadMessage.textContent = "Only JPG, PNG and WebP images are allowed.";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    uploadMessage.textContent = "Image must be smaller than 5 MB.";
    return;
  }

  uploadButton.disabled = true;
  uploadMessage.textContent = "Uploading image...";

  try {
    const uploadData = new FormData();
    uploadData.append("file", file);
    uploadData.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: uploadData
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || "Image upload failed.");
    }

    imageUrlInput.value = result.secure_url;
    uploadMessage.textContent = "Image uploaded successfully!";

  } catch (error) {
    uploadMessage.textContent = error.message || "Unable to upload image.";
  } finally {
    uploadButton.disabled = false;
  }
});

// GET ARTICLE DETAILS
function getArticle(status) {
  return {
    title: titleInput.value.trim(),
    slug: slugInput.value.trim(),
    category: document.getElementById("category").value,
    image: imageUrlInput.value.trim(),
    seoDescription: document.getElementById("seoDescription").value.trim(),
    content: document.getElementById("content").value.trim(),
    status
  };
}

// UPDATE DASHBOARD COUNTS
function updateStats() {
  document.getElementById("publishedCount").textContent =
    articles.filter(a => a.status === "published").length;

  document.getElementById("draftCount").textContent =
    articles.filter(a => a.status === "draft").length;
}

// DISPLAY ARTICLES WITH PUBLISH BUTTON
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

    if (article.status === "draft") {
      const publishButton = document.createElement("button");

      publishButton.type = "button";
      publishButton.textContent = "Publish Article";

      publishButton.addEventListener("click", () => {
        publishDraft(article.id, publishButton);
      });

      item.appendChild(publishButton);
    }

    articleList.appendChild(item);
  });
}

// LOAD ARTICLES
async function loadArticles() {
  try {
    const response = await fetch(API_BASE + "/articles", {
      credentials: "same-origin"
    });

    if (!response.ok) {
      throw new Error("Unable to load articles");
    }

    const data = await response.json();
    articles = Array.isArray(data.articles) ? data.articles : [];

    updateStats();
    renderArticles();

    message.textContent = "Articles loaded successfully.";

  } catch (error) {
    message.textContent =
      "Unable to load articles. Please check your connection.";
  }
}

// PUBLISH EXISTING DRAFT
async function publishDraft(id, button) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
    message.textContent = "Invalid article ID.";
    return;
  }

  if (!confirm("Are you sure you want to publish this article?")) {
    return;
  }

  button.disabled = true;
  button.textContent = "Publishing...";

  try {
    const response = await fetch(
      API_BASE + "/articles/" + encodeURIComponent(id) + "/publish",
      {
        method: "POST",
        credentials: "same-origin"
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Publishing failed.");
    }

    message.textContent = "Article published successfully!";
    await loadArticles();

  } catch (error) {
    message.textContent = error.message || "Unable to publish article.";
    button.disabled = false;
    button.textContent = "Publish Article";
  }
}

// SAVE NEW ARTICLE OR DRAFT
async function saveArticle(status) {
  if (!form.reportValidity()) return;

  const article = getArticle(status);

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

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Save failed");
    }

    message.textContent = status === "published"
      ? "Article published successfully!"
      : "Draft saved successfully!";

    form.reset();
    uploadMessage.textContent = "Select an image and upload it.";

    await loadArticles();

  } catch (error) {
    message.textContent = error.message || "Unable to save article.";
  }
}

document.getElementById("saveDraft")
  .addEventListener("click", () => saveArticle("draft"));

document.getElementById("publishArticle")
  .addEventListener("click", () => saveArticle("published"));

loadArticles();
