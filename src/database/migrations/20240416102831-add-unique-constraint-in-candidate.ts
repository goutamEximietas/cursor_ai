'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.changeColumn('Candidates', 'phone', {
      type: Sequelize.JSONB,
      allowNull: false,
    });
    await queryInterface.addIndex('Candidates', ['phone'], {
      unique: true,
      name: 'candidate_unique_phone_index',
    });
    await queryInterface.changeColumn('Candidates', 'email', {
      type: Sequelize.STRING,
      allowNull: false,
    });
    await queryInterface.addIndex('Candidates', ['email'], {
      unique: true,
      name: 'candidate_unique_email_index',
    });
  },

  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.removeIndex(
      'Candidates',
      'candidate_unique_phone_index',
    );
    await queryInterface.removeIndex(
      'Candidates',
      'candidate_unique_email_index',
    );

    await queryInterface.changeColumn('Candidates', 'phone', {
      type: Sequelize.JSON,
      allowNull: true,
    });
    await queryInterface.changeColumn('Candidates', 'email', {
      type: Sequelize.STRING,
    });
  },
};
