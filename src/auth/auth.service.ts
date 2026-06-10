/**
 * 认证服务层 - 处理用户注册与登录的核心业务逻辑
 * 功能：用户注册（密码加密）、用户登录（密码校验）
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../user/user.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /**
   * 用户注册
   * - 验证用户名格式（2-20位字母或中文）
   * - 验证密码格式（至少6位，包含字母和数字）
   * - 检查用户名是否已被占用
   * -密码使用bcrypt加密（salt rounds: 10）
   * @param username 用户名
   * @param password 明文密码
   * @returns 注册结果（成功返回用户信息，失败返回错误消息）
   */
  async register(
    username: string,
    password: string,
  ): Promise<{ success: boolean; message?: string; data?: Partial<User> }> {
    // 验证用户名格式：2-20位字母或中文
    if (!/^[a-zA-Z一-龥]{2,20}$/.test(username)) {
      return { success: false, message: '用户名需要是2-20位字母或中文' };
    }

    // 验证密码格式：至少6位，必须包含字母和数字
    if (!/^(?=.*[a-zA-Z])(?=.*\d).{6,}$/.test(password)) {
      return { success: false, message: '密码至少6位，包含字母和数字' };
    }

    // 检查用户名是否已被占用
    const existingUser = await this.userRepository.findOne({
      where: { username },
    });
    if (existingUser) {
      return { success: false, message: '用户名已存在' };
    }

    // 使用bcrypt对密码进行加密存储
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({
      username,
      password: hashedPassword,
    });
    await this.userRepository.save(user);

    // 返回用户信息时移除密码字段（防止泄露）
    const { password: _password, ...result } = user;
    return { success: true, data: result };
  }

  /**
   * 用户登录
   * - 根据用户名查找用户
   * - 使用bcrypt对比明文密码与存储的哈希密码
   * @param username 用户名
   * @param password 明文密码
   * @returns 登录结果（成功返回用户信息，失败返回错误消息）
   */
  async login(
    username: string,
    password: string,
  ): Promise<{ success: boolean; message?: string; data?: Partial<User> }> {
    // 根据用户名查找用户
    const user = await this.userRepository.findOne({ where: { username } });
    if (!user) {
      return { success: false, message: '用户名或密码错误' };
    }

    // 使用bcrypt compare验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return { success: false, message: '用户名或密码错误' };
    }

    // 返回用户信息时移除密码字段
    const { password: _password, ...result } = user;
    return { success: true, data: result };
  }
}
