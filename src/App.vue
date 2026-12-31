<script setup lang="ts">
import { RouterView } from 'vue-router';
import 'vue-sonner/style.css';
import { Toaster } from '@/components/ui/sonner';
import { useTheme } from '@/composables/useTheme';

const { isDark } = useTheme();
</script>

<template>
  <RouterView />
  <Toaster rich-colors position="bottom-right" :theme="isDark ? 'dark' : 'light'" />
</template>
