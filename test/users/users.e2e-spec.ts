import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { appSetup } from '../../src/setup/app.setup';
import request from 'supertest';
import { PaginationViewDto } from '../../src/core/dto/base.paginated.view-dto';
import { UserViewModel } from '../../src/modules/user-accounts/users/api/view-dto/user.view-model';
import { randomUUID } from 'node:crypto';

describe('UsersController (e2e)', () => {
  let app: INestApplication;

  const basicAuth = {
    username: 'admin',
    password: 'qwerty',
  };

  const validUserDto = {
    login: 'Test',
    password: 'Test123',
    email: 'example@example.dev',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    appSetup(app);

    await app.init();
  });

  beforeEach(async () => {
    await request(app.getHttpServer())
      .delete('/app/testing/all-data')
      .expect(204);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /app/sa/users', () => {
    it('should return 401 without authorization', async () => {
      await request(app.getHttpServer()).get('/app/sa/users').expect(401);
    });

    it('should return empty users list', async () => {
      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users).toEqual({
        pagesCount: 0,
        page: 1,
        pageSize: 10,
        totalCount: 0,
        items: [],
      });
    });

    it('should return created user', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send(validUserDto)
        .expect(201);

      const createdUser = createResponse.body as UserViewModel;

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users.totalCount).toBe(1);
      expect(users.items).toHaveLength(1);

      const user = users.items[0];

      expect(user.id).toBe(createdUser.id);
      expect(user.login).toBe(validUserDto.login);
      expect(user.email).toBe(validUserDto.email);

      expect(typeof user.createdAt).toBe('string');
    });

    it('should find users by login term', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'AlphaUser',
          password: 'Test123',
          email: 'alpha@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'BetaUser',
          password: 'Test123',
          email: 'beta@example.dev',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .query({ searchLoginTerm: 'alpha' })
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users.totalCount).toBe(1);
      expect(users.items).toHaveLength(1);
      expect(users.items[0].login).toBe('AlphaUser');
    });

    it('should find users by email term', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'FirstUser',
          password: 'Test123',
          email: 'first@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'SecondUser',
          password: 'Test123',
          email: 'target@example.dev',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .query({ searchEmailTerm: 'TARGET' })
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users.totalCount).toBe(1);
      expect(users.items).toHaveLength(1);
      expect(users.items[0].email).toBe('target@example.dev');
    });

    it('should sort users by login in ASC order', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'log02',
          password: 'Test123',
          email: 'log02@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'loSer',
          password: 'Test123',
          email: 'loser@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'log01',
          password: 'Test123',
          email: 'log01@example.dev',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .query({
          sortBy: 'login',
          sortDirection: 'asc',
        })
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users.totalCount).toBe(3);

      expect(users.items.map((user) => user.login)).toEqual([
        'loSer',
        'log01',
        'log02',
      ]);
    });

    it('should sort users by login in DESC order', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'log01',
          password: 'Test123',
          email: 'log01@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'loSer',
          password: 'Test123',
          email: 'loser@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'log02',
          password: 'Test123',
          email: 'log02@example.dev',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .query({
          sortBy: 'login',
          sortDirection: 'desc',
        })
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users.totalCount).toBe(3);

      expect(users.items.map((user) => user.login)).toEqual([
        'log02',
        'log01',
        'loSer',
      ]);
    });

    it('should return second page of users', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'Alpha',
          password: 'Test123',
          email: 'alpha@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'Beta',
          password: 'Test123',
          email: 'beta@example.dev',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'Charlie',
          password: 'Test123',
          email: 'charlie@example.dev',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .query({
          pageNumber: 2,
          pageSize: 2,
          sortBy: 'login',
          sortDirection: 'asc',
        })
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users.pagesCount).toBe(2);
      expect(users.page).toBe(2);
      expect(users.pageSize).toBe(2);
      expect(users.totalCount).toBe(3);
      expect(users.items).toHaveLength(1);

      expect(users.items[0]).toEqual(
        expect.objectContaining({
          login: 'Charlie',
          email: 'charlie@example.dev',
        }),
      );
    });

    it('should find users by login or email term', async () => {
      // Подходит только по login: содержит "seR".
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'loSer',
          password: 'Test123',
          email: 'first@example.dev',
        })
        .expect(201);

      // Подходит только по email: содержит ".com".
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'log01',
          password: 'Test123',
          email: 'second@example.com',
        })
        .expect(201);

      // Не подходит ни по login, ни по email.
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'Alpha',
          password: 'Test123',
          email: 'alpha@example.dev',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .query({
          pageSize: 15,
          pageNumber: 1,
          searchLoginTerm: 'seR',
          searchEmailTerm: '.com',
          sortBy: 'login',
          sortDirection: 'asc',
        })
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      // Проверяем OR:
      // login содержит "seR" ИЛИ email содержит ".com".
      expect(users.totalCount).toBe(2);
      expect(users.items).toHaveLength(2);

      expect(users.items.map((user) => user.login)).toEqual(['loSer', 'log01']);
    });
  });

  describe('POST /app/sa/users', () => {
    it('should create user', async () => {
      const response = await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send(validUserDto)
        .expect(201);

      const createdUser = response.body as UserViewModel;

      expect(createdUser.id).toEqual(expect.any(String));
      expect(createdUser.login).toBe(validUserDto.login);
      expect(createdUser.email).toBe(validUserDto.email);
      expect(typeof createdUser.createdAt).toBe('string');
    });

    it('should return 401 without authorization', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .send(validUserDto)
        .expect(401);
    });

    it('should return 400 for incorrect input data', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: '',
          password: '',
          email: '',
        })
        .expect(400);
    });

    it('should return 400 if email already exists', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send(validUserDto)
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: 'AnotherUser',
          password: 'Test123',
          email: validUserDto.email,
        })
        .expect(400);
    });

    it('should return 400 if login already exists', async () => {
      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send(validUserDto)
        .expect(201);

      await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send({
          login: validUserDto.login,
          password: 'Test123',
          email: 'another@example.dev',
        })
        .expect(400);
    });
  });

  describe('DELETE /app/sa/users/:id', () => {
    it('should delete user', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send(validUserDto)
        .expect(201);

      const createdUser = createResponse.body as UserViewModel;

      await request(app.getHttpServer())
        .delete(`/app/sa/users/${createdUser.id}`)
        .auth(basicAuth.username, basicAuth.password)
        .expect(204);

      const response = await request(app.getHttpServer())
        .get('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .expect(200);

      const users = response.body as PaginationViewDto<UserViewModel>;

      expect(users.totalCount).toBe(0);
      expect(users.items).toEqual([]);
    });

    it('should return 401 without authorization', async () => {
      await request(app.getHttpServer())
        .delete(`/app/sa/users/${randomUUID()}`)
        .expect(401);
    });

    it('should return 404 if user does not exist', async () => {
      await request(app.getHttpServer())
        .delete(`/app/sa/users/${randomUUID()}`)
        .auth(basicAuth.username, basicAuth.password)
        .expect(404);
    });

    it('should return 404 when deleting user twice', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/app/sa/users')
        .auth(basicAuth.username, basicAuth.password)
        .send(validUserDto)
        .expect(201);

      const createdUser = createResponse.body as UserViewModel;

      await request(app.getHttpServer())
        .delete(`/app/sa/users/${createdUser.id}`)
        .auth(basicAuth.username, basicAuth.password)
        .expect(204);

      await request(app.getHttpServer())
        .delete(`/app/sa/users/${createdUser.id}`)
        .auth(basicAuth.username, basicAuth.password)
        .expect(404);
    });
  });
});
