import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class VerifyDonationDto {
  @IsString()
  @IsNotEmpty()
  razorpayOrderId: string;

  @IsString()
  @IsNotEmpty()
  razorpayPaymentId: string;

  @IsString()
  @IsNotEmpty()
  razorpaySignature: string;

  @IsNumber()
  @Min(100, { message: 'Donation amount must be at least ₹100' })
  amount: number;

  @IsString()
  @IsNotEmpty()
  donorName: string;

  @IsEmail()
  @IsNotEmpty()
  donorEmail: string;

  @IsString()
  @IsOptional()
  donorPhone?: string;

  @IsString()
  @IsOptional()
  projectId?: string;
}
