import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import ChatLayout from '@/views/ChatLayout.vue';
import LoginView from '@/views/LoginView.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginView },
    {
      path: '/',
      name: 'chat',
      component: ChatLayout,
      meta: { requiresAuth: true },
    },
  ],
});

router.beforeEach((to) => {
  if (to.name === 'login' && typeof document !== 'undefined') {
    document.documentElement.removeAttribute('data-theme');
  }

  const authStore = useAuthStore();
  if (to.meta.requiresAuth && !authStore.accessToken) {
    return { name: 'login' };
  }
  if (to.name === 'login' && authStore.accessToken) {
    return { name: 'chat' };
  }
  return true;
});
