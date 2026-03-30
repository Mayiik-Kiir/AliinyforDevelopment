// ================= SUPABASE CONFIG =================
const SUPABASE_URL = "https://ttohvfyjxkopfcrgiqlr.supabase.co"
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR0b2h2ZnlqeGtvcGZjcmdpcWxyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwMTU2ODMsImV4cCI6MjA4OTU5MTY4M30.gdx99g_z0RjXDTWZU7Oj1EYto0Boes_gWC-XIRjKagQ"

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY)

// ================= GLOBAL ELEMENTS =================
const logoutBtn = document.getElementById("logoutBtn")
const fileInput = document.getElementById("imageFile")
const preview = document.getElementById("previewImage")

// ================= TOAST (REPLACES ALERT) =================
function showToast(message){
  const toast = document.createElement("div")
  toast.innerText = message

  toast.className = `
    fixed bottom-5 right-5 
    bg-teal-900 text-white 
    px-5 py-3 rounded-lg shadow-lg 
    opacity-0 transition
  `

  document.body.appendChild(toast)

  setTimeout(() => toast.classList.remove("opacity-0"), 50)
  setTimeout(() => toast.remove(), 3000)
}

let editingPostId = null

function showToast(message){
  const toast = document.createElement("div")
  toast.innerText = message
  toast.className = "fixed bottom-5 right-5 bg-teal-900 text-white px-5 py-3 rounded-lg shadow-lg"
  document.body.appendChild(toast)
  setTimeout(()=>toast.remove(),3000)
}

// ================= IMAGE PREVIEW =================
if(fileInput){
  fileInput.onchange = () => {
    const file = fileInput.files[0]

    if(file){
      preview.src = URL.createObjectURL(file)
      preview.classList.remove("hidden")
    }
  }
}

// ================= LOGOUT =================
if(logoutBtn){
  logoutBtn.onclick = async () => {
    await supabaseClient.auth.signOut()
    location.reload()
  }
}

// ================= DETECT PAGE =================
const isBlogPage = document.getElementById("articlesContainer")
const isAdminPage = document.getElementById("posts")

// ================= INIT =================
document.addEventListener("DOMContentLoaded", () => {

  if (isBlogPage) loadPosts()

  if (isAdminPage) {
    checkAuth().then(isAllowed => {
      if(isAllowed) setupAdmin()
    })
  }

  setupLogin()
})


// ===================================================
// ================= BLOG SECTION =====================
// ===================================================

// ================= LOAD POSTS =================
async function loadPosts(){

  const { data, error } = await supabaseClient
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })

  if(error) return console.error(error)

  const grid = document.getElementById("articlesGrid")
  const full = document.getElementById("articlesContainer")

  grid.innerHTML = ""
  full.innerHTML = ""

  data.forEach((post, index) => {

    const id = index + 1
    const image = post.image_url || "assets/blog/default.jpg"

    const card = document.createElement("div")
    card.className = "bg-white rounded-xl shadow-sm hover:shadow-md transition overflow-hidden"

    card.innerHTML = `
      <img src="${image}" class="w-full h-56 object-cover">
      <div class="p-5">
        <h3 class="text-lg font-semibold text-teal-900">${post.title}</h3>
        <p class="text-sm text-gray-600 mt-2 line-clamp-3">
          ${post.content.slice(0, 100)}...
        </p>
        <a href="#article${id}" class="text-yellow-500 font-medium mt-3 inline-block">
          Read More →
        </a>
      </div>
    `

    grid.appendChild(card)

    const articleEl = document.createElement("div")
    articleEl.id = "article" + id
    articleEl.className = "bg-white p-8 rounded-xl shadow-sm"

    articleEl.innerHTML = `
      <h2 class="text-3xl font-bold text-teal-900 mb-4">${post.title}</h2>
      <img src="${image}" class="w-full h-[400px] md:h-[500px] object-cover rounded-xl mb-6">
      <p class="text-gray-700 leading-relaxed mb-6">${post.content}</p>

      <div class="flex items-center gap-6 text-sm text-gray-500 border-t border-b py-4 mb-6">
        <button id="likeBtn${id}" class="flex items-center gap-2 hover:text-yellow-500 transition">
          ❤️ <span id="likeCount${id}">0</span>
        </button>
        👁 <span id="viewCount${id}">0</span>
        💬 <span id="commentCount${id}">0</span>
      </div>

      <div>
        <input placeholder="Your name" class="border p-2 w-full mb-2 rounded-lg">
        <textarea placeholder="Write comment" class="border p-2 w-full mb-2 rounded-lg"></textarea>
        <button class="comment-btn bg-yellow-500 hover:bg-yellow-600 text-white px-5 py-2 rounded-lg">
          Post Comment
        </button>
      </div>

      <div class="comment-list text-sm mt-4"></div>
    `

    full.appendChild(articleEl)

    initArticle({ id, post_id: post.id })
  })
}

// ================= ARTICLE INIT =================
function initArticle(article){
  trackView(article)
  loadStats(article)
  setupLike(article)

  const el = document.querySelector(`#article${article.id}`)
  setupComments(article, el)
}

// ================= VIEW =================
async function trackView(article){
  const key = "viewed_" + article.post_id
  if(localStorage.getItem(key)) return

  await supabaseClient.from('views').insert([{ post_id: article.post_id }])
  localStorage.setItem(key, true)
}

// ================= STATS =================
async function loadStats(article){

  const { count: views } = await supabaseClient.from('views')
    .select('*', { count: 'exact', head: true })
    .eq('post_id', article.post_id)

  const { count: likes } = await supabaseClient.from('likes')
    .select('*', { count: 'exact', head: true })
    .eq('post_id', article.post_id)

  const { count: comments } = await supabaseClient.from('comments')
    .select('*', { count: 'exact', head: true })
    .eq('post_id', article.post_id)

  document.getElementById("viewCount"+article.id).innerText = views || 0
  document.getElementById("likeCount"+article.id).innerText = likes || 0
  document.getElementById("commentCount"+article.id).innerText = comments || 0
}

// ================= LIKE =================
function setupLike(article){

  const btn = document.getElementById("likeBtn" + article.id)
  const key = "liked_" + article.post_id

  if(localStorage.getItem(key)){
    btn.classList.add("text-yellow-500")
  }

  btn.onclick = async () => {
    if(localStorage.getItem(key)) return

    await supabaseClient.from('likes').insert([{ post_id: article.post_id }])
    localStorage.setItem(key, true)
    btn.classList.add("text-yellow-500")

    loadStats(article)
  }
}

// ================= COMMENTS =================
function setupComments(article, el){

  const nameInput = el.querySelector("input")
  const textArea = el.querySelector("textarea")
  const button = el.querySelector(".comment-btn")
  const list = el.querySelector(".comment-list")

  loadComments(article, list)

  button.onclick = async () => {

    const name = nameInput.value.trim()
    const content = textArea.value.trim()

    if(!name || !content){
      showToast("Please fill all fields")
      return
    }

    await supabaseClient.from('comments')
      .insert([{ post_id: article.post_id, name, content }])

    nameInput.value = ""
    textArea.value = ""

    loadComments(article, list)
    loadStats(article)
    showToast("Comment added")
  }
}

// ================= LOAD COMMENTS =================
async function loadComments(article, container){

  const { data } = await supabaseClient
    .from('comments')
    .select('*')
    .eq('post_id', article.post_id)
    .order('created_at', { ascending: false })

  container.innerHTML = ""

  if(!data || data.length === 0){
    container.innerHTML = "<p class='text-gray-400'>No comments</p>"
    return
  }

  data.forEach(c => {
    const div = document.createElement("div")
    div.className = "border-b py-2"
    div.innerHTML = `<strong>${c.name}</strong><br>${c.content}`
    container.appendChild(div)
  })
}


// ===================================================
// ================= ADMIN SECTION ====================
// ===================================================

// ================= AUTH =================
const ADMIN_EMAIL = "akolkutkuei@gmail.com"

async function checkAuth(){
  const { data: { user } } = await supabaseClient.auth.getUser()

  if(!user || user.email !== ADMIN_EMAIL){
    document.getElementById("loginSection").style.display = "flex"
    document.getElementById("adminPanel").classList.add("hidden")
    return false
  }

  document.getElementById("loginSection").style.display = "none"
  document.getElementById("adminPanel").classList.remove("hidden")
  logoutBtn.classList.remove("hidden")
  return true
}

// ================= LOGIN =================
function setupLogin(){

  const loginBtn = document.getElementById("loginBtn")

  if(loginBtn){
    loginBtn.onclick = async () => {

      const email = document.getElementById("email").value
      const password = document.getElementById("password").value

      const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      })

      if(error){
        showToast(error.message)
        return
      }

      showToast("Login successful")
      checkAuth()
    }
  }
}

// ================= ADMIN SETUP =================
function setupAdmin(){
  document.getElementById("publishBtn").onclick = createPost
  loadAdminPosts()
}

//===========Edit Post==========
function setupAdmin(){
  document.getElementById("publishBtn").onclick = createPost
  loadAdminPosts()
}

function editPost(id, title, content, image){
  editingPostId = id
  document.getElementById("title").value = title
  document.getElementById("content").value = content

  if(image){
    preview.src = image
    preview.classList.remove("hidden")
  }

  showToast("Editing post")
}

// ================= CREATE POST =================
async function createPost(){
  const title = document.getElementById("title").value.trim()
  const content = document.getElementById("content").value.trim()
  const file = fileInput.files[0]

  if(!title || !content) return showToast("Fill all fields")

  let imageUrl = preview.src || "assets/blog/default.jpg"

  if(file){
    const fileName = crypto.randomUUID() + file.name

    await supabaseClient.storage.from('blog-images').upload(fileName, file)

    const { data } = supabaseClient.storage.from('blog-images').getPublicUrl(fileName)
    imageUrl = data.publicUrl
  }

  if(editingPostId){
    await supabaseClient.from('posts')
      .update({ title, content, image_url: imageUrl })
      .eq('id', editingPostId)

    showToast("Post updated")
    editingPostId = null

  } else {
    await supabaseClient.from('posts')
      .insert([{ title, content, image_url: imageUrl }])

    showToast("Post created")
  }

  document.getElementById("title").value = ""
  document.getElementById("content").value = ""
  preview.classList.add("hidden")
  fileInput.value = ""

  loadAdminPosts()
}
// ================= LOAD ADMIN POSTS =================
async function loadAdminPosts(){
  const { data } = await supabaseClient
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })

  const container = document.getElementById("posts")
  container.innerHTML = ""

  data.forEach(post => {
    const div = document.createElement("div")
    div.className = "bg-white p-4 rounded-xl shadow flex justify-between"

    div.innerHTML = `
      <span>${post.title}</span>
      <div class="flex gap-2">
        <button onclick="editPost(${post.id}, \`${post.title}\`, \`${post.content}\`, \`${post.image_url}\`)" class="bg-blue-500 text-white px-3 py-1 rounded">Edit</button>
        <button onclick="deletePost(${post.id})" class="bg-red-500 text-white px-3 py-1 rounded">Delete</button>
      </div>
    `

    container.appendChild(div)
  })
}

// ================= DELETE =================
async function deletePost(id){
  await supabaseClient.from('posts').delete().eq('id', id)
  showToast("Deleted")
  loadAdminPosts()
}

document.addEventListener("DOMContentLoaded", async () => {
  setupLogin()
  if(await checkAuth()) setupAdmin()
})