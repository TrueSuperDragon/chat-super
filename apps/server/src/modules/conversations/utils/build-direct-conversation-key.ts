export const buildDirectConversationKey = (firstUserId: string, secondUserId: string): string => {
  return [firstUserId, secondUserId].sort((left: string, right: string) => left.localeCompare(right)).join(':');
};
