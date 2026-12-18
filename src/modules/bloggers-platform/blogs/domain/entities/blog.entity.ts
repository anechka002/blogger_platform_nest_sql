import { BaseDBEntity } from '../../../../../core/domain/entities/baseDBEntity';
import type { Relation } from 'typeorm';
import { Column, Entity, OneToMany } from 'typeorm';
import { PostEntity } from '../../../posts/domain/entities/post.entity';
import { CreateBlogDomainDto } from '../dto/create-blog.domain.dto';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';

@Entity()
export class Blog extends BaseDBEntity {
  @Column({ type: 'varchar', length: 15, collation: 'C' })
  name: string;

  @Column({ type: 'varchar', length: 500 })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  websiteUrl: string;

  @Column({ type: 'boolean', default: false })
  isMembership: boolean;

  @OneToMany(() => PostEntity, (post) => post.blog)
  posts: Relation<PostEntity[]>;

  static createInstanceBlog(dto: CreateBlogDomainDto): Blog {
    const blog = new this();

    blog.name = dto.name;
    blog.description = dto.description;
    blog.websiteUrl = dto.websiteUrl;
    blog.isMembership = false;

    return blog;
  }

  updateDetails(dto: CreateBlogDomainDto): void {
    this.name = dto.name;
    this.description = dto.description;
    this.websiteUrl = dto.websiteUrl;
  }

  makeDeleted(): void {
    if (this.deletedAt !== null) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Blog is already deleted',
      });
    }

    this.deletedAt = new Date();
  }
}
