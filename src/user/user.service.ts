/**
 * 用户服务层 - 处理用户数据的业务逻辑
 * 功能：用户查询、资料更新、头像更新、账户删除
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { Emotion } from '../emotion/emotion.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Emotion)
    private emotionRepository: Repository<Emotion>,
  ) {}

  /**
   * 根据用户名查找用户
   * @param username 用户名
   * @returns 匹配的用户或null
   */
  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { username } });
  }

  /**
   * 根据用户ID查找用户
   * @param id 用户ID
   * @returns 匹配的用户或null
   */
  async findById(id: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  /**
   * 创建新用户（内部使用，通常通过AuthService注册）
   * @param username 用户名
   * @param password加密后的密码
   * @returns 创建的用户实体
   */
  async create(username: string, password: string): Promise<User> {
    const user = this.userRepository.create({ username, password });
    return this.userRepository.save(user);
  }

  /**
   * 更新用户头像
   * @param userId 用户ID
   * @param avatar 头像URL路径
   * @returns 更新后的用户信息
   */
  async updateAvatar(userId: number, avatar: string): Promise<User | null> {
    await this.userRepository.update(userId, { avatar });
    return this.findById(userId);
  }

  /**
   * 更新用户资料（用户名和可选密码）
   * @param userId 用户ID
   * @param username新的用户名
   * @param password 可选的新密码（加密后的）
   * @returns 更新后的用户信息
   */
  async updateProfile(
    userId: number,
    username: string,
    password?: string,
  ): Promise<User | null> {
    const updateData: Partial<User> = { username };
    if (password) {
      updateData.password = password;
    }
    await this.userRepository.update(userId, updateData);
    return this.findById(userId);
  }

  /**
   * 移除用户对象中的密码字段（工具方法）
   * @param user 用户实体
   * @returns 不包含password字段的用户对象
   */
  stripPassword(user: User): Omit<User, 'password'> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, ...result } = user;
    return result;
  }

  /**
   * 删除用户账户（删除关联的情绪记录）
   * 先删除该用户的所有情绪记录，再删除用户本身
   * @param userId 用户ID
   */
  async deleteUser(userId: number): Promise<void> {
    // 先删除该用户的所有情绪记录（保持数据完整性）
    await this.emotionRepository.delete({ userId });
    // 再删除用户本身
    await this.userRepository.delete(userId);
  }
}
