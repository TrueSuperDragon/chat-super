import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiClient } from '@/lib/api';
import type { Contact } from '@/types';

export const useContactsStore = defineStore('contacts', () => {
  const items = ref<Contact[]>([]);

  const fetchContacts = async (): Promise<void> => {
    const response = await apiClient.get<Contact[]>('/contacts');
    items.value = response.data;
  };

  const updateContactAlias = async (contactId: string, alias: string): Promise<Contact> => {
    const response = await apiClient.patch<Contact>(`/contacts/${contactId}`, {
      alias,
    });

    const nextContact = response.data;
    const targetIndex = items.value.findIndex((contact) => contact.id === contactId);
    if (targetIndex >= 0) {
      items.value.splice(targetIndex, 1, nextContact);
    } else {
      items.value.push(nextContact);
    }

    return nextContact;
  };

  return {
    items,
    fetchContacts,
    updateContactAlias,
  };
});
