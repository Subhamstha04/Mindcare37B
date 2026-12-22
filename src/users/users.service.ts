
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';

import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User, UserDocument } from './schemas/user.schema.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const existing = await this.userModel
      .findOne({ email: createUserDto.email.toLowerCase() })
      .exec();

    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      10,
    );

    const created = new this.userModel({
      ...createUserDto,
      email: createUserDto.email.toLowerCase(),
      password: hashedPassword,
    });

    const saved = await created.save();

    return this.sanitize(saved);
  }

  async findAll() {
    const users = await this.userModel.find().exec();

    return users.map((user) => this.sanitize(user));
  }

  async findOne(id: string) {
    const user = await this.userModel.findById(id).exec();

    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }

    return this.sanitize(user);
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const updated = await this.userModel
      .findByIdAndUpdate(id, updateUserDto, {
        new: true,
        runValidators: true,
      })
      .exec();

    if (!updated) {
      throw new NotFoundException(`User ${id} not found`);
    }

    return this.sanitize(updated);
  }

  async remove(id: string) {
    const deleted = await this.userModel
      .findByIdAndDelete(id)
      .exec();

    if (!deleted) {
      throw new NotFoundException(`User ${id} not found`);
    }

    return this.sanitize(deleted);
  }

  private sanitize(user: UserDocument) {
  const obj = user.toObject();

  return Object.fromEntries(
    Object.entries(obj).filter(([key]) => key !== 'password'),
  );
}
}
