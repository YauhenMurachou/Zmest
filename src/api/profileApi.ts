import {
  ApiResponse,
  Profile,
  ResultCodeEnum,
  api,
  profileAPI,
} from 'src/api/api';
import { EditProfileType } from 'src/types';

export const profileApi = {
  async getProfile(userId: number | null) {
    if (userId === null) {
      throw new Error('User ID is required');
    }
    const response = await profileAPI.getProfile(userId);
    return response.data;
  },

  async getStatus(userId: number) {
    const response = await profileAPI.getStatus(userId);
    return response.data;
  },

  async updateStatus(status: string) {
    const response = await profileAPI.updateStatus(status);
    return response.data;
  },

  async editProfileInfo(profile: EditProfileType) {
    const response = await profileAPI.updateProfile(profile);
    return response.data;
  },

  async sendPhoto(file: File | null): Promise<Profile['photos']> {
    let formData: FormData | undefined;
    if (file) {
      formData = new FormData();
      formData.append('image', file);
    }

    const { data } = await api.request<ApiResponse<Pick<Profile, 'photos'>>>({
      method: file ? 'PUT' : 'DELETE',
      url: '/profile/photo',
      data: formData,
    });

    const photos = data.data?.photos;
    if (data.resultCode !== ResultCodeEnum.Success || !photos) {
      throw new Error('Profile photo update failed');
    }

    const valid = file
      ? [photos.small, photos.large].every(
          (url) => typeof url === 'string' && url.trim().length > 0
        )
      : photos.small === null && photos.large === null;
    if (!valid) {
      throw new Error('Invalid profile photo response');
    }

    return photos;
  },
};
