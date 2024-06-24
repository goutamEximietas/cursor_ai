'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Supports', {
      supportID: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      supportFileKey: {
        type: Sequelize.ARRAY(Sequelize.JSON),
        allowNull: false,
      },
      message: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      isTicketClosed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      createdBy: {
        type: Sequelize.STRING,
      },
      updatedBy: {
        type: Sequelize.STRING,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
    await queryInterface.addConstraint('Supports', {
      fields: ['createdBy'],
      type: 'foreign key',
      name: 'fk_supports_createdBy',
      references: {
        table: 'Users',
        field: 'email',
      },
      onDelete: 'CASCADE',
    });

    await queryInterface.addConstraint('Supports', {
      fields: ['updatedBy'],
      type: 'foreign key',
      name: 'fk_supports_updatedBy',
      references: {
        table: 'Users',
        field: 'email',
      },
      onDelete: 'CASCADE',
    });
  },
  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.removeConstraint('Supports', 'fk_supports_updatedBy');
    await queryInterface.removeConstraint('Supports', 'fk_supports_createdBy');
    await queryInterface.dropTable('Supports');
  },
};
