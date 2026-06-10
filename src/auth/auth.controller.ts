/**
 * 认证控制器 - 处理用户注册与登录的HTTP请求
 * 接口前缀：/api/auth
 */
import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 用户注册接口
   * POST /api/auth/register
   * Body: { username: string, password: string }
   */
  @Post('register')
  async register(@Body() body: { username: string; password: string }) {
    return this.authService.register(body.username, body.password);
  }

  /**
   * 用户登录接口
   * POST /api/auth/login
   * Body: { username: string, password: string }
   */
  @Post('login')
  async login(@Body() body: { username: string; password: string }) {
    return this.authService.login(body.username, body.password);
  }
}
