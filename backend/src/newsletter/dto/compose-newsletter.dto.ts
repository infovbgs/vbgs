import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ComposeNewsletterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject: string;

  @IsString()
  @IsNotEmpty()
  body: string;
}
