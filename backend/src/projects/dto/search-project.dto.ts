import { IsOptional, IsString, IsNumber } from 'class-validator';

export class SearchProjectDto {
  @IsString()
  @IsOptional()
  category?: string;

  @IsNumber()
  @IsOptional()
  minGoal?: number;

  @IsNumber()
  @IsOptional()
  maxGoal?: number;
}
