import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {PrismaService} from '../prisma/prisma.service.js';
import { UpdateContactAliasDto } from './dto/update-contact-alias.dto.js';

@Injectable()
export class ContactsService {
    public constructor(private readonly prismaService: PrismaService) {
    }

    public async ensureMutualContact(userId: string, targetUserId: string): Promise<void> {
        if (userId === targetUserId) {
            return;
        }

        await this.prismaService.$transaction([
            this.prismaService.contact.upsert({
                where: {
                    ownerId_targetId: {
                        ownerId: userId,
                        targetId: targetUserId,
                    },
                },
                update: {},
                create: {
                    ownerId: userId,
                    targetId: targetUserId,
                },
            }),
            this.prismaService.contact.upsert({
                where: {
                    ownerId_targetId: {
                        ownerId: targetUserId,
                        targetId: userId,
                    },
                },
                update: {},
                create: {
                    ownerId: targetUserId,
                    targetId: userId,
                },
            }),
        ]);
    }

    public async getContacts(userId: string) {
        const contacts = await this.prismaService.contact.findMany({
            where: {ownerId: userId},
            include: {
                target: {
                    select: {
                        id: true,
                        username: true,
                        displayName: true,
                        slogan: true,
                        avatarUrl: true,
                        createdAt: true,
                    },
                },
            },
            orderBy: {createdAt: 'asc'},
        });

        return contacts.map((contact) => ({
            id: contact.id,
            alias: contact.alias,
            user: {...contact.target, joinTime: contact.target.createdAt},
        }));
    }

    public async updateContactAlias(userId: string, contactId: string, dto: UpdateContactAliasDto) {
        const existingContact = await this.prismaService.contact.findFirst({
            where: {
                id: contactId,
                ownerId: userId,
            },
            include: {
                target: {
                    select: {
                        id: true,
                        username: true,
                        displayName: true,
                        slogan: true,
                        avatarUrl: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!existingContact) {
            throw new NotFoundException('联系人不存在');
        }

        const nextAlias = dto.alias?.trim() ?? '';
        if (dto.alias !== undefined && nextAlias.length > 24) {
            throw new BadRequestException('备注不能超过 24 个字符');
        }

        const updatedContact = await this.prismaService.contact.update({
            where: { id: existingContact.id },
            data: {
                alias: nextAlias || null,
            },
            include: {
                target: {
                    select: {
                        id: true,
                        username: true,
                        displayName: true,
                        slogan: true,
                        avatarUrl: true,
                        createdAt: true,
                    },
                },
            },
        });

        return {
            id: updatedContact.id,
            alias: updatedContact.alias,
            user: { ...updatedContact.target, joinTime: updatedContact.target.createdAt },
        };
    }
}
