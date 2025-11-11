import { User as PrismaUser } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class UserEntity implements PrismaUser {
    @ApiProperty({ example: 1 })
    id: number;

    @ApiProperty({ example: 'John Doe' })
    name: string;

    @ApiProperty({ example: 'john@example.com' })
    email: string;

    @ApiProperty({ description: 'Hashed password', writeOnly: true })
    password: string;

    @ApiProperty({ type: String })
    createdAt: Date;
}
