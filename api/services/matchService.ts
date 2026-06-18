import { db } from '../db.js';
import type { User, Skill, Task, MatchRecommendation } from '../../shared/types.js';

export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function jaccardSimilarity(arr1: string[], arr2: string[]): number {
  const set1 = new Set(arr1.map((s) => s.toLowerCase()));
  const set2 = new Set(arr2.map((s) => s.toLowerCase()));

  if (set1.size === 0 && set2.size === 0) return 0;

  const intersection = new Set<string>();
  set1.forEach((item) => {
    if (set2.has(item)) {
      intersection.add(item);
    }
  });

  const union = new Set<string>([...set1, ...set2]);

  return intersection.size / union.size;
}

export interface MatchScoreInput {
  tags1: string[];
  tags2: string[];
  lat1: number;
  lng1: number;
  lat2: number;
  lng2: number;
  reputationScore: number;
}

export function calculateMatchScore(input: MatchScoreInput): {
  score: number;
  tagScore: number;
  distanceScore: number;
  reputationScore: number;
  distanceKm: number;
  tagMatches: string[];
} {
  const { tags1, tags2, lat1, lng1, lat2, lng2, reputationScore } = input;

  const tagScore = jaccardSimilarity(tags1, tags2);

  const distanceKm = haversineDistance(lat1, lng1, lat2, lng2);
  const distanceScore = 1 / (1 + distanceKm / 5);

  const repScore = reputationScore / 100;

  const score = tagScore * 0.5 + distanceScore * 0.3 + repScore * 0.2;

  const set1 = new Set(tags1.map((s) => s.toLowerCase()));
  const set2 = new Set(tags2.map((s) => s.toLowerCase()));
  const tagMatches: string[] = [];
  set1.forEach((item) => {
    if (set2.has(item)) {
      tagMatches.push(item);
    }
  });

  return {
    score,
    tagScore,
    distanceScore,
    reputationScore: repScore,
    distanceKm,
    tagMatches,
  };
}

export function getRecommendations(userId: number): MatchRecommendation[] {
  const user = db.getUserById(userId);
  if (!user) return [];

  const allSkills = db.getAllSkills();
  const allTasks = db.getAllTasks();

  const recommendations: MatchRecommendation[] = [];

  const userOpenTasks = allTasks.filter(
    (task) => task.requesterId === userId && task.status === 'open',
  );

  userOpenTasks.forEach((task) => {
    allSkills
      .filter((skill) => skill.providerId !== userId)
      .forEach((skill) => {
        const skillProvider = db.getUserById(skill.providerId);
        if (!skillProvider) return;

        const result = calculateMatchScore({
          tags1: task.tags,
          tags2: skill.tags,
          lat1: user.latitude,
          lng1: user.longitude,
          lat2: skillProvider.latitude,
          lng2: skillProvider.longitude,
          reputationScore: skillProvider.reputationScore,
        });

        if (result.score > 0.2) {
          const matchReasons: string[] = [];
          if (result.tagMatches.length > 0) {
            matchReasons.push(
              `标签匹配: ${result.tagMatches.slice(0, 3).join('、')}`,
            );
          }
          if (result.distanceKm < 50) {
            matchReasons.push(
              `距离相近: 约 ${result.distanceKm.toFixed(1)} km`,
            );
          }
          if (skillProvider.reputationScore >= 85) {
            matchReasons.push(
              `高信誉用户: ${skillProvider.reputationScore} 分`,
            );
          }
          if (skill.rating >= 4.5) {
            matchReasons.push(`高评分技能: ${skill.rating.toFixed(1)} 分`);
          }

          recommendations.push({
            id: `skill-${task.id}-${skill.id}`,
            type: 'skill_for_task',
            matchScore: result.score,
            matchReasons,
            distanceKm: result.distanceKm,
            skill,
            task,
          });
        }
      });
  });

  const userSkills = allSkills.filter((skill) => skill.providerId === userId);

  userSkills.forEach((userSkill) => {
    allTasks
      .filter((task) => task.requesterId !== userId && task.status === 'open')
      .forEach((task) => {
        const taskRequester = db.getUserById(task.requesterId);
        if (!taskRequester) return;

        const result = calculateMatchScore({
          tags1: userSkill.tags,
          tags2: task.tags,
          lat1: user.latitude,
          lng1: user.longitude,
          lat2: taskRequester.latitude,
          lng2: taskRequester.longitude,
          reputationScore: taskRequester.reputationScore,
        });

        if (result.score > 0.2) {
          const matchReasons: string[] = [];
          if (result.tagMatches.length > 0) {
            matchReasons.push(
              `标签匹配: ${result.tagMatches.slice(0, 3).join('、')}`,
            );
          }
          if (result.distanceKm < 50) {
            matchReasons.push(
              `距离相近: 约 ${result.distanceKm.toFixed(1)} km`,
            );
          }
          if (task.urgency === 'high') {
            matchReasons.push('任务紧急，优先推荐');
          }
          if (taskRequester.reputationScore >= 85) {
            matchReasons.push(
              `发布者信誉良好: ${taskRequester.reputationScore} 分`,
            );
          }

          recommendations.push({
            id: `task-${userSkill.id}-${task.id}`,
            type: 'task_for_skill',
            matchScore: result.score,
            matchReasons,
            distanceKm: result.distanceKm,
            skill: userSkill,
            task,
          });
        }
      });
  });

  recommendations.sort((a, b) => b.matchScore - a.matchScore);

  return recommendations;
}
