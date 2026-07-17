import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ContactDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsOptional()
  subject?: string;

  @IsString()
  @IsNotEmpty()
  message: string;
}

export class SubscribeDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;
}

export class ReplyContactDto {
  @IsString()
  @IsNotEmpty()
  message: string;
}
