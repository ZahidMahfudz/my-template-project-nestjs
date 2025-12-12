import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import {
  JWTPayload,
  loginResponse,
  registerResponse,
  setupAdminResponse,
  TokenResponse,
  ValidateUser,
} from 'src/models/interfaces/auth.interface';
import {
  CreateAdminValidation,
  LoginValidation,
  RegisterValidation,
} from 'src/models/validations/auth.validation';
import * as bcrypt from 'bcrypt';
import { generateId } from 'src/utils/id-generator.utils';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from 'src/models/enum/user-role.enum';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async registerNewUser(
    payload: RegisterValidation,
  ): Promise<registerResponse> {
    // Check if username or email already exists
    this.logger.debug(
      `Attempting service to register user: ${payload.username}`,
    );

    this.logger.debug(
      `check existing user by ${payload.username} and ${payload.email}`,
    );
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: payload.username }, { email: payload.email }],
      },
    });

    if (existingUser) {
      this.logger.warn(
        `Registration failed — username or email already exists: ${payload.username}`,
      );
      throw new ConflictException('Username or email already exists');
    }
    this.logger.debug(
      `data ${payload.username} and ${payload.email} is valid for new users to be register`,
    );

    //make hash password
    this.logger.debug(`make a hashed password `);
    const hashedPassword: string = await bcrypt.hash(payload.password, 10);
    this.logger.debug(`hash password: ${hashedPassword}`);

    // Create new user
    this.logger.debug(`insert new user ${payload.username} to database by orm`);
    const newUser = await this.prisma.user.create({
      data: {
        userId: generateId('USR'),
        username: payload.username,
        email: payload.email,
        password: hashedPassword,
        fullName: payload.fullname || null,
        phoneNumber: payload.phoneNumber || null,
        role: 'USER',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    this.logger.debug(`return response to client`);
    return {
      success: true,
      massage: 'User registered successfully',
      data: {
        userId: newUser.userId,
        username: newUser.username,
        email: newUser.email,
        password: newUser.password,
        fullName: newUser.fullName || undefined,
        phoneNumber: newUser.phoneNumber || undefined,
        role: newUser.role,
        createAt: newUser.createdAt,
        updateAt: newUser.updatedAt,
      },
    };
  }

  async createAdminAccount(
    adminSetupSecret: string,
    payload: CreateAdminValidation,
  ): Promise<setupAdminResponse> {
    this.logger.debug(`Attempting service to create admin account`);

    // Verify admin setup secret
    const expectedSecret = process.env.ADMIN_SETUP_SECRET;
    const isAdminSetupUsed = process.env.ADMIN_SETUP_USED === 'true';

    if (!expectedSecret) {
      this.logger.error(`Admin setup secret is not configured in .env`);
      throw new ConflictException('Admin setup secret is not configured');
    }

    if (isAdminSetupUsed) {
      this.logger.warn(`Admin account has already been set up`);
      throw new ConflictException('Admin account has already been set up');
    }

    if (adminSetupSecret !== expectedSecret) {
      this.logger.warn(`Invalid admin setup secret provided`);
      throw new ConflictException('Invalid admin setup secret provided');
    }

    // Hash password
    this.logger.debug(`Hashing admin password`);
    const hashedPassword: string = await bcrypt.hash(payload.password, 10);

    // Create admin user
    this.logger.debug(`Creating admin user in the database`);
    const newAdmin = await this.prisma.user.create({
      data: {
        userId: generateId('ADM'),
        username: payload.username,
        email: payload.email,
        password: hashedPassword,
        role: 'ADMIN',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    // Mark admin setup as used
    process.env.ADMIN_SETUP_USED = 'true';

    this.logger.debug(
      `Admin account created: ${payload.username}, ${payload.email}`,
    );

    return {
      success: true,
      message: 'Admin account created successfully',
      data: {
        userId: newAdmin.userId,
        username: newAdmin.username,
        email: newAdmin.email,
        password: newAdmin.password,
        role: newAdmin.role,
        createdAt: newAdmin.createdAt,
        updatedAt: newAdmin.updatedAt,
      },
    };
  }

  async validateUser(email: string, password: string): Promise<ValidateUser> {
    this.logger.debug(`Validating user with email: ${email}`);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    return {
      userId: user.userId,
      username: user.username,
      email: user.email,
      role: user.role,
    };
  }

  async findUserById(username: string): Promise<JWTPayload> {
    this.logger.debug(`Finding user by username: ${username}`);
    const user = await this.prisma.user.findUnique({ where: { username } });

    if (!user) throw new UnauthorizedException('Invalid credentials');

    return {
      userId: user.userId,
      username: user.username,
      email: user.email,
      role: user.role as UserRole,
    };
  }

  private generateTokens(payload: JWTPayload): TokenResponse {
    this.logger.debug(
      `Generating access and refresh tokens for user: ${payload.username}`,
    );

    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_ACCESS_SECRET,
      expiresIn: '15m',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '7d',
    });

    this.logger.debug(`Tokens generated successfully`);

    return { accessToken, refreshToken };
  }

  async login(payload: LoginValidation): Promise<loginResponse> {
    this.logger.debug(`Logging in user with email: ${payload.email}`);
    const user = await this.validateUser(payload.email, payload.password);

    if (!user) {
      this.logger.warn(`Login failed for email: ${payload.email}`);
      throw new UnauthorizedException('Invalid credentials');
    }

    const Jwtpayload: JWTPayload = {
      userId: user.userId,
      username: user.username,
      email: user.email,
      role: user.role as UserRole,
    };

    const tokens = this.generateTokens(Jwtpayload);
    this.logger.debug(`User logged in successfully: ${payload.email}`);

    await this.prisma.refreshToken.create({
      data: {
        tokenId: generateId('RTK'),
        token: tokens.refreshToken,
        userId: user.userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return {
      success: true,
      message: 'Login successful',
      tokens,
    };
  }

  async refreshTokens(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    // cek refresh token valid di database
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!stored) {
      throw new ForbiddenException('Invalid refresh token');
    }

    const user = stored.user;

    const payload: JWTPayload = {
      userId: user.userId,
      email: user.email,
      username: user.username,
      role: user.role as UserRole,
    };

    const newTokens = this.generateTokens(payload);

    // update refresh token lama → baru
    await this.prisma.refreshToken.update({
      where: { tokenId: stored.tokenId },
      data: { token: newTokens.refreshToken },
    });

    return newTokens;
  }

  async logout(userId: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { userId } });
    if (!user) throw new ForbiddenException('User not found');

    await this.prisma.refreshToken.deleteMany({
      where: { userId },
    });

    return { message: 'Logout successful' };
  }
}
