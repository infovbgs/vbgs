import { IsIn, IsNotEmpty, IsString, Length } from 'class-validator';

export class CreateReviewDto {
  @IsString()
  @IsNotEmpty({ message: 'Review text is required' })
  @Length(10, 500, { message: 'Review must be between 10 and 500 characters' })
  quote: string;
}

export class UpdateReviewStatusDto {
  @IsString()
  @IsIn(['APPROVED', 'REJECTED', 'PENDING'])
  status: 'APPROVED' | 'REJECTED' | 'PENDING';
}
