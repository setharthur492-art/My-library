// My Library: searches the Open Library API (free, no API key needed).
const form = document.getElementById("search-form");
const queryInput = document.getElementById("query");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const savedEl = document.getElementById("saved");
const reader = document.getElementById("reader");
const readerFrame = document.getElementById("reader-frame");
const readerTitle = document.getElementById("reader-title");

const clearAllButton = document.getElementById("clear-all");

let saved = loadSaved();
renderSaved();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchBooks(queryInput.value.trim());
});

async function searchBooks(query) {
  if (!query) return;
  statusEl.textContent = "Searching...";
  resultsEl.innerHTML = "";
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=12`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Server returned ${response.status}`);
    const data = await response.json();

    const books = data.docs.map((doc) => ({
      id: doc.key,
      title: doc.title,
      author: doc.author_name ? doc.author_name[0] : "Unknown author",
      year: doc.first_publish_year || "Year unknown",
      ia: doc.ia ? doc.ia[0] : null, // Internet Archive id, needed to open the book
      access: doc.ebook_access || "no_ebook", // "public" means free to read
      cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
    }));

    statusEl.textContent = books.length ? `${data.numFound.toLocaleString()} books found. Showing ${books.length}.` : "";
    renderBooks(books, resultsEl, "Save", saveBook, `No books found for "${query}". Try a different search.`);
  } catch (error) {
    statusEl.textContent = "Could not load books. Check your internet connection and try again.";
    console.error(error);
  }
}

function renderBooks(books, container, buttonLabel, onClick, emptyMessage) {
  container.innerHTML = "";
  if (!books.length) {
    container.innerHTML = `<p class="empty">${emptyMessage}</p>`;
    return;
  }
  for (const book of books) {
    const card = document.createElement("article");
    card.className = "book";

    const cover = book.cover
      ? Object.assign(document.createElement("img"), { src: book.cover, alt: `Cover of ${book.title}`, loading: "lazy" })
      : Object.assign(document.createElement("div"), { className: "no-cover", textContent: "No cover" });

    const title = Object.assign(document.createElement("h3"), { textContent: book.title });
    const info = Object.assign(document.createElement("p"), { textContent: `${book.author}, ${book.year}` });
    const actions = document.createElement("div");
    actions.className = "actions";

    // Free books open inside the app; others link to Open Library.
    if (book.access === "public" && book.ia) {
      const readButton = Object.assign(document.createElement("button"), { textContent: "Read" });
      readButton.addEventListener("click", () => openReader(book));
      actions.append(readButton);
    } else {
      const link = Object.assign(document.createElement("a"), {
        href: `https://openlibrary.org${book.id}`,
        textContent: book.access === "borrowable" ? "Borrow on Open Library" : "Open Library",
        target: "_blank",
        rel: "noopener",
      });
      actions.append(link);
    }

    const button = Object.assign(document.createElement("button"), { textContent: buttonLabel });
    button.addEventListener("click", () => onClick(book));
    actions.append(button);

    card.append(cover, title, info, actions);
    container.append(card);
  }
}

function saveBook(book) {
  if (saved.some((b) => b.id === book.id)) return;
  saved.push(book);
  persist();
  renderSaved();
}

function removeBook(book) {
  saved = saved.filter((b) => b.id !== book.id);
  persist();
  renderSaved();
}

function renderSaved() {
  renderBooks(saved, savedEl, "Remove", removeBook, "Nothing saved yet. Search for a book and press Save.");
}

// localStorage keeps the reading list after the page is closed.
function persist() {
  localStorage.setItem("readingList", JSON.stringify(saved));
}

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem("readingList")) || [];
  } catch {
    return [];
  }
}

// Clear all: ask first, then empty the reading list.
clearAllButton.addEventListener("click", () => {
  if (saved.length === 0) return;
  if (confirm("Remove all books from your reading list?")) {
    saved = [];
    persist();
    renderSaved();
  }
});

// Lets the app be installed and work offline (needs https, e.g. GitHub Pages).
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("service-worker.js");
}

// Reader: shows the book in a pop-up window using the Internet Archive viewer.
function openReader(book) {
  readerTitle.textContent = book.title;
  readerFrame.src = `https://archive.org/embed/${encodeURIComponent(book.ia)}`;
  reader.showModal();
}

function closeReader() {
  reader.close();
  readerFrame.src = "about:blank";
}

document.getElementById("reader-close").addEventListener("click", closeReader);
reader.addEventListener("cancel", () => { readerFrame.src = "about:blank"; }); // Esc key

// Welcome: ask for the name once, remember it, and greet the person.
const nameDialog = document.getElementById("name-dialog");
const nameForm = document.getElementById("name-form");
const nameInput = document.getElementById("name-input");
const welcomeEl = document.getElementById("welcome");
const changeNameButton = document.getElementById("change-name");

function getName() {
  try {
    return localStorage.getItem("userName") || "";
  } catch {
    return "";
  }
}

function showWelcome() {
  const name = getName();
  welcomeEl.textContent = name ? `Welcome, ${name}` : "";
  changeNameButton.textContent = name ? "Change name" : "Add your name";
}

nameForm.addEventListener("submit", () => {
  const name = nameInput.value.trim();
  if (!name) return;
  try {
    localStorage.setItem("userName", name);
  } catch {}
  showWelcome();
});

changeNameButton.addEventListener("click", () => {
  nameInput.value = getName();
  nameDialog.showModal();
});

showWelcome();
if (!getName()) nameDialog.showModal();
