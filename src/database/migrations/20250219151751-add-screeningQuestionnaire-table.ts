'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    //add screeningQuestionnaire table
    await queryInterface.createTable('ScreeningQuestionnaire', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      dataObject: {
        type: Sequelize.JSONB,
        allowNull: false,
      },
      applicationID: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
    //add foreign key constraints
    await queryInterface.addConstraint('ScreeningQuestionnaire', {
      fields: ['applicationID'],
      type: 'foreign key',
      name: 'fk_screeningQuestionnaire_applications',
      references: {
        table: 'Applications',
        field: 'applicationID',
      },
      onDelete: 'CASCADE',
    });
  },
  async down(queryInterface: any, Sequelize: any) {
    //remove screeningQuestionnaire table and fk constraints
    await queryInterface.removeConstraint(
      'ScreeningQuestionnaire',
      'fk_screeningQuestionnaire_applications',
    );
    await queryInterface.dropTable('ScreeningQuestionnaire');
  },
};
