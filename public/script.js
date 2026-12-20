const articles = [
  {title:"How Artificial Intelligence Is Changing Everyday Life",category:"Technology",icon:"✦",description:"A simple introduction to AI tools and the ways they are changing work, learning and daily life."},
  {title:"Understanding the News: A Guide for Curious Readers",category:"News",icon:"◉",description:"Learn how to follow important developments, check sources and understand the bigger picture."},
  {title:"Five Practical Ways to Make Learning More Effective",category:"Education",icon:"▤",description:"Simple habits that can help you organise information, practise regularly and build understanding."},
  {title:"The Science Behind the Technology We Use",category:"Science",icon:"✧",description:"Explore the scientific ideas behind familiar devices and modern innovations."},
  {title:"What Is the Internet of Things?",category:"Technology",icon:"⌘",description:"Discover how connected devices collect and share information in homes, farms and cities."},
  {title:"Why Digital Literacy Matters",category:"Education",icon:"▣",description:"A beginner-friendly look at evaluating online information and using digital tools responsibly."}
];
let isKannada = false;
const grid = document.getElementById("articleGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");

function renderArticles(){
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const filtered = articles.filter(a => (category === "all" || a.category === category) && (a.title.toLowerCase().includes(query) || a.description.toLowerCase().includes(query) || a.category.toLowerCase().includes(query)));
  grid.innerHTML = filtered.map(a => `<article class="article-card">
    <div class="article-visual ${a.category.toLowerCase()}">${a.icon}</div>
    <div class="article-content"><span class="article-category">${a.category}</span>
    <h3>${a.title}</h3><p>${a.description}</p>
    <a class="read-link" href="mailto:hello@maheshreddy.com?subject=${encodeURIComponent("I am interested in: "+a.title)}">Read more →</a></div></article>`).join("");
  document.getElementById("emptyState").hidden = filtered.length !== 0;
}
searchInput.addEventListener("input",renderArticles);
categoryFilter.addEventListener("change",renderArticles);
document.querySelectorAll(".category-card").forEach(card => card.addEventListener("click",()=>{
  categoryFilter.value=card.dataset.category;
  renderArticles();
  document.getElementById("articles").scrollIntoView({behavior:"smooth"});
}));
document.getElementById("languageToggle").addEventListener("click",()=>{
  isKannada=!isKannada;
  document.querySelectorAll("[data-en][data-kn]").forEach(el=>{el.innerHTML=isKannada?el.dataset.kn:el.dataset.en;});
  document.getElementById("languageToggle").textContent=isKannada?"English":"ಕನ್ನಡ";
});
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("mainNav").classList.remove("open")));
document.getElementById("year").textContent=new Date().getFullYear();
renderArticles();
