<template>
  <aside class="sidebar sidebar--contacts">
    <div class="sidebar__header">
      <div>
        <h2 class="sidebar__title">联系人</h2>
      </div>
      <div class="sidebar__header-actions">
        <span class="sidebar__count">{{ filteredContacts.length }}</span>
      </div>
    </div>
    <div class="sidebar__search-row">
      <div class="sidebar__search">
        <input v-model="keyword" class="sidebar__search-input" placeholder="搜索联系人..." type="text"/>
      </div>
    </div>
    <div class="sidebar__list">
      <template v-if="filteredContacts.length > 0">
        <button
            v-for="contact in filteredContacts"
            :key="contact.id"
            class="contact-nav-item"
            :class="{ 'contact-nav-item--active': selectedContactId === contact.id }"
            @click="emit('select', contact.id)"
        >
          <div class="contact-nav-item__left">
            <span class="contact-nav-item__avatar">
                          <img v-if="contact.user.avatarUrl" :src="contact.user.avatarUrl"
                               class="conversation-item__avatar" alt=""/>
            <span v-else class="conversation-item__avatar">{{
                (contact.alias || contact.user.displayName).slice(0, 1)
              }}</span>
            </span>
            <div class="contact-nav-item__meta">
              <strong>{{ contact.alias || contact.user.displayName }}</strong>
              <span>@{{ contact.user.username }}</span>
            </div>
          </div>
          <span class="contact-nav-item__action">
            {{ selectedContactId === contact.id ? '已选中' : '查看资料' }}
          </span>
        </button>
      </template>
      <p v-else class="sidebar__empty">暂无联系人</p>
    </div>
  </aside>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import type {Contact} from '@/types';

const props = defineProps<{
  contacts: Contact[];
  selectedContactId: string;
}>();

const emit = defineEmits<{
  select: [contactId: string];
}>();


const formatTime = (time: string | undefined) => {
  if (!time) {
    return '';
  }
  return new Date(new Date(time).getTime()).toLocaleString();
}

const keyword = ref('');

const filteredContacts = computed(() => {
  const normalizedKeyword = keyword.value.trim().toLowerCase();

  if (!normalizedKeyword) {
    return props.contacts;
  }

  return props.contacts.filter((contact) => {
    const displayName = (contact.alias || contact.user.displayName).toLowerCase();
    const username = contact.user.username.toLowerCase();

    return displayName.includes(normalizedKeyword) || username.includes(normalizedKeyword);
  });
});
</script>
