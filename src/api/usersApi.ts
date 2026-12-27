import { followAPI, usersAPI } from 'src/api/api';

export const usersApi = {
  async getUsers(
    currentPage = 1,
    pageSize = 10,
    name?: string,
    followed?: boolean
  ) {
    const response = await usersAPI.getUsers(
      currentPage,
      pageSize,
      name,
      followed
    );
    return response.data;
  },

  async isFollowing(userId: number) {
    const response = await followAPI.checkFollow(userId);
    return response.data;
  },

  async getFriends(currentPage = 1, pageSize = 10, name?: string) {
    return this.getUsers(currentPage, pageSize, name, true);
  },

  async followUsers(userId: number) {
    const response = await followAPI.follow(userId);
    return response.data;
  },

  async unFollowUsers(userId: number) {
    const response = await followAPI.unfollow(userId);
    return response.data;
  },
};
