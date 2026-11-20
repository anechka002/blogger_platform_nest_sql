import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../domain/entities/user.entity';
import { Repository } from 'typeorm';

@Injectable()
export class UsersRepository {
  //инжектирование модели через DI
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  public async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
    });
  }

  public async save(user: User): Promise<void> {
    await this.userRepository.save(user);
  }

  public async createUser(user: User): Promise<string> {
    const savedUser = await this.userRepository.save(user);
    return savedUser.id;
  }

  public async findByEmailIncludingDeleted(
    email: string,
  ): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      withDeleted: true,
    });
  }

  public async findByLoginIncludingDeleted(
    login: string,
  ): Promise<User | null> {
    return this.userRepository.findOne({
      where: { login },
      withDeleted: true,
    });
  }

  public async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOneBy({ email });
  }

  public async findByLogin(login: string): Promise<User | null> {
    return this.userRepository.findOneBy({ login });
  }

  public async findByConfirmationCode(code: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: {
        userAccountState: {
          confirmationCode: code,
        },
      },
      relations: {
        userAccountState: true,
      },
    });
  }

  public async findByRecoveryCode(code: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: {
        userAccountState: {
          recoveryCode: code,
        },
      },
      relations: {
        userAccountState: true,
      },
    });
  }

  public async findByEmailWithAccountState(
    email: string,
  ): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      relations: { userAccountState: true },
    });
  }

  // Находит пользователя по одному введённому значению, оно может быть как логином, так и email
  async findByLoginOrEmail(loginOrEmail: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: [{ login: loginOrEmail }, { email: loginOrEmail }],
    });
  }
}
