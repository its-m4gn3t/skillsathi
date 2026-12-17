import { create } from 'zustand';
import toast from 'react-hot-toast';
import {
  searchSkills,
  getSkill,
  getMySkills,
  createSkill as createSkillApi,
  updateSkill as updateSkillApi,
  deleteSkill as deleteSkillApi,
} from '@/services/skills';

const useSkillStore = create((set) => ({
  skills: [],
  skill: null,
  mySkills: [],
  loading: false,

  fetchSkills: async (params = {}) => {
    set({ loading: true });
    try {
      const data = await searchSkills(params);
      set({ skills: data?.items || [], loading: false });
    } catch {
      toast.error('Could not fetch skills.');
      set({ loading: false });
    }
  },

  fetchSkillById: async (id) => {
    set({ loading: true, skill: null });
    try {
      const data = await getSkill(id);
      set({ skill: data?.skill || null, loading: false });
    } catch {
      toast.error('Could not fetch skill details.');
      set({ loading: false });
    }
  },

  fetchMySkills: async () => {
    set({ loading: true });
    try {
      const data = await getMySkills();
      set({ mySkills: data?.items || [], loading: false });
    } catch {
      toast.error('Could not fetch your skills.');
      set({ loading: false });
    }
  },

  createSkill: async (formData) => {
    set({ loading: true });
    try {
      const data = await createSkillApi(formData);
      const skill = data?.skill || data;
      toast.success('Skill created successfully!');
      set((state) => ({
        mySkills: [skill, ...state.mySkills],
        loading: false,
      }));
      return skill;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create skill.');
      set({ loading: false });
      return null;
    }
  },

  updateSkill: async (skillId, formData) => {
    set({ loading: true });
    try {
      const data = await updateSkillApi(skillId, formData);
      const updatedSkill = data?.skill || data;
      toast.success('Skill updated successfully!');
      set((state) => ({
        mySkills: state.mySkills.map((skill) => (
          skill._id === skillId ? updatedSkill : skill
        )),
        loading: false,
      }));
      return updatedSkill;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update skill.');
      set({ loading: false });
      return null;
    }
  },

  deleteSkill: async (skillId) => {
    try {
      await deleteSkillApi(skillId);
      toast.success('Skill deleted successfully!');
      set((state) => ({
        mySkills: state.mySkills.filter((skill) => skill._id !== skillId),
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete skill.');
    }
  },
}));

export default useSkillStore;
