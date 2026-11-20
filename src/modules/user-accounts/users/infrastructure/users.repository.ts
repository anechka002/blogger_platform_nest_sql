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
    return await this.userRepository.findOne({
      where: { email },
      withDeleted: true,
    });
  }

  public async findByLoginIncludingDeleted(
    login: string,
  ): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { login },
      withDeleted: true,
    });
  }

  public async findByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOneBy({ email });
  }

  public async findByLogin(login: string): Promise<User | null> {
    return await this.userRepository.findOneBy({ login });
  }

  // async findByConfirmationCode(code: string): Promise<UserDocument | null> {
  //   return this.UserModel.findOne({
  //     'emailConfirmation.confirmationCode': code,
  //   });
  // }

  // async findByRecoveryCode(code: string): Promise<UserDocument | null> {
  //   return this.UserModel.findOne({
  //     'passwordRecovery.recoveryCode': code,
  //   });
  // }

  // async create(user: User1): Promise<UserDocument> {
  //   const userDocument = new this.UserModel(user);
  //   await userDocument.save();
  //   return userDocument;
  // }

  // async findByLoginOrEmail(loginOrEmail: string): Promise<UserDocument | null> {
  //   return this.UserModel.findOne({
  //     $or: [{ login: loginOrEmail }, { email: loginOrEmail }],
  //     deletedAt: null,
  //   });
  // }
  //
  // async findOrNotFoundFail(id: Types.ObjectId): Promise<UserDocument> {
  //   const user = await this.findById(id);
  //   if (!user) {
  //     throw new DomainException({
  //       code: DomainExceptionCode.NotFound,
  //       message: 'User not found',
  //     });
  //   }
  //   return user;
  // }
}
