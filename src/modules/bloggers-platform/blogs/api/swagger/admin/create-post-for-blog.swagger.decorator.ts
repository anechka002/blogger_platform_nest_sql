import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { APIErrorResult } from '../../../../../../core/exceptions/filters/api-error-result';
import { ExtendedPostViewDto } from '../../../../posts/api/view-dto/extended-post.view-dto';
import { CreatePostInputDto } from '../../../../posts/api/input-dto/posts.input-dto';

export function CreatePostForBlogSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Create new post for specific blog',
    }),

    ApiBody({
      description: 'Data for constructing new Post entity',
      type: CreatePostInputDto,
    }),

    ApiCreatedResponse({
      description: 'Returns the newly created post',
      type: ExtendedPostViewDto,
    }),

    ApiNotFoundResponse({
      description: "If specified blog doesn't exists",
    }),

    ApiBadRequestResponse({
      description: 'If the inputModel has incorrect values',
      type: APIErrorResult,
    }),

    ApiUnauthorizedResponse({
      description: 'Unauthorized',
    }),
  );
}
