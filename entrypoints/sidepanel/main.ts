import { createApp } from 'vue';
import '@/assets/base.css';
import App from '@/components/App.vue';

createApp(App, { surface: 'sidepanel' }).mount('#app');
