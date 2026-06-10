/**
 * 用户控制器 - 处理用户相关HTTP请求
 * 接口前缀：/api/users
 * 功能：获取用户信息、更新资料、上传头像、删除账户
 */
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { UserService } from './user.service';

@Controller('api/users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * 获取用户信息
   * GET /api/users/:id
   * @returns 用户信息（不包含密码）
   */
  @Get(':id')
  async getUser(@Param('id', ParseIntPipe) id: number) {
    const user = await this.userService.findById(id);
    if (!user) {
      return { success: false, message: 'User not found' };
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _password, ...result } = user;
    return { success: true, data: result };
  }

  /**
   * 更新用户资料（用户名和可选密码）
   * PUT /api/users/:id
   * Body: { username: string, password?: string }
   */
  @Put(':id')
  async updateProfile(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { username?: string; password?: string },
  ) {
    if (!body.username) {
      return { success: false, message: 'Username is required' };
    }
    try {
      const user = await this.userService.updateProfile(
        id,
        body.username,
        body.password || undefined,
      );
      if (!user) {
        return { success: false, message: 'User not found' };
      }
      const { password: _password, ...result } = user;
      return { success: true, data: result };
    } catch {
      return { success: false, message: 'Username already exists' };
    }
  }

  /**
   * 上传用户头像
   * POST /api/users/:id/avatar
   * 上传文件字段名：avatar，限制5MB
   * 文件存储到 uploads/avatars 目录
   */
  @Post(':id/avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const uploadPath = join(__dirname, '..', '..', 'uploads', 'avatars');
          // 自动创建头像上传目录（如果不存在）
          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        // 自定义文件名：avatar-{时间戳}-{随机数}.{扩展名}
        filename: (_req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `avatar-${uniqueSuffix}${ext}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async uploadAvatar(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      return { success: false, message: 'No file uploaded' };
    }
    const avatarPath = `/uploads/avatars/${file.filename}`;
    const user = await this.userService.updateAvatar(id, avatarPath);
    if (!user) {
      return { success: false, message: 'User not found' };
    }
    const { password: _password, ...result } = user;
    return { success: true, data: result };
  }

  /**
   * 删除用户账户
   * DELETE /api/users/:id
   * 删除该用户的所有情绪记录
   */
  @Delete(':id')
  async deleteUser(@Param('id', ParseIntPipe) id: number) {
    try {
      await this.userService.deleteUser(id);
      return { success: true, message: 'Account deleted successfully' };
    } catch {
      return { success: false, message: 'Failed to delete account' };
    }
  }
}
