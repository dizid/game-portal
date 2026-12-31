import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createHead } from '@unhead/vue/client'
import router from './router'
import App from './App.vue'
import './assets/main.css'

const app = createApp(App)
const head = createHead()

app.use(createPinia())
app.use(head)
app.use(router)

// GA4: track page views on route change (SPA-aware)
declare function gtag(...args: unknown[]): void
router.afterEach((to) => {
  // Deferred so the new page's <title> is in place before it is reported
  setTimeout(() => {
    if (typeof gtag === 'function') {
      gtag('event', 'page_view', {
        page_path: to.fullPath,
        page_title: document.title,
      })
    }
  }, 100)
})

app.mount('#app')
