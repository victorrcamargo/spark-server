import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

type SanitizedUser = Omit<User, 'password'>;

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) { }

  async create(createUserDto: CreateUserDto): Promise<SanitizedUser> {
    const hashedPassword = await this.hashPassword(createUserDto.password);

    try {
      const user = await this.prisma.user.create({
        data: {
          name: createUserDto.name,
          email: createUserDto.email,
          password: hashedPassword,
        },
      });

      return this.excludePassword(user);
    } catch (error) {
      this.handleKnownPrismaErrors(error);
    }
  }

  async findAll(): Promise<SanitizedUser[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { id: 'asc' },
    });

    return users.map((user) => this.excludePassword(user));
  }

  async findOne(id: number): Promise<SanitizedUser> {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return this.excludePassword(user);
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<SanitizedUser> {
    const data: Prisma.UserUpdateInput = {};

    if (updateUserDto.name !== undefined) {
      data.name = updateUserDto.name;
    }

    if (updateUserDto.email !== undefined) {
      data.email = updateUserDto.email;
    }

    if (updateUserDto.password !== undefined) {
      data.password = await this.hashPassword(updateUserDto.password);
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('No fields provided to update');
    }

    try {
      const updatedUser = await this.prisma.user.update({
        where: { id },
        data,
      });

      return this.excludePassword(updatedUser);
    } catch (error) {
      this.handleKnownPrismaErrors(error, id);
    }
  }

  async remove(id: number): Promise<SanitizedUser> {
    try {
      const deletedUser = await this.prisma.user.delete({ where: { id } });
      return this.excludePassword(deletedUser);
    } catch (error) {
      this.handleKnownPrismaErrors(error, id);
    }
  }

  private excludePassword(user: User): SanitizedUser {
    const { password, ...sanitizedUser } = user;
    return sanitizedUser;
  }

  private hashPassword(rawPassword: string): Promise<string> {
    return bcrypt.hash(rawPassword, 10);
  }

  private handleKnownPrismaErrors(error: unknown, id?: number): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Email already exists');
      }

      if (error.code === 'P2025') {
        throw new NotFoundException(
          id ? `User with id ${id} not found` : 'User not found',
        );
      }
    }

    throw error;
  }
}
